import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { getAnthropicClient } from "./anthropic";
import { getModel } from "./env";
import { AppError } from "./errors";
import { clamp } from "./format";
import {
  SYSTEM_PROMPT,
  buildSenpaiPoolBlock,
  buildUserPrompt,
  type PromptJunior,
  type PromptSenpai,
  type PromptTrust,
} from "./prompt";
import { matchOutputSchema, type MatchOutput } from "./schemas";

/**
 * `fallbacks: "default"` は、安全性分類器がリクエストを拒否したときに
 * Anthropic 側で別モデルに回してくれる。拒否がそのまま失敗になるのを防ぐ。
 */
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

/** 出力は短い。thinking と本文を合わせても十分収まる余裕を取る。 */
const MAX_TOKENS = 8_000;

/** 提示する上限。増やすほど「選べない」に戻るので、商品として3で止める。 */
export const MAX_CANDIDATES = 3;

export interface MatchRequest {
  junior: PromptJunior;
  senpais: readonly PromptSenpai[];
  trusts: readonly PromptTrust[];
  slots: readonly string[];
}

export interface ResolvedCandidate {
  /** プールの中から解決済みであることが保証される。 */
  senpai: PromptSenpai;
  reason: string;
  questions: string[];
  dmDraft: string;
}

export interface MatchResult {
  candidates: ResolvedCandidate[];
  caution: string;
  usage: {
    model: string;
    inputTokens: number;
    outputTokens: number;
    latencyMs: number;
  };
}

/**
 * 生成結果を UI とデータベースが扱える形に整える。
 *
 * 文字数はプロンプトでも指示しているが、破られたときに画面が崩れないよう
 * ここでも切り詰める。同じ先輩を2回出してきた場合は先勝ちで落とす。
 */
export function normalizeOutput(output: MatchOutput): MatchOutput {
  const seen = new Set<string>();
  const candidates: MatchOutput["candidates"] = [];

  for (const candidate of output.candidates) {
    const slug = candidate.senpai_slug.trim();
    const key = slug.toLowerCase();
    if (!slug || seen.has(key)) continue;
    seen.add(key);

    candidates.push({
      senpai_slug: slug,
      reason: clamp(candidate.reason, 100),
      questions: candidate.questions
        .map((question) => clamp(question, 40))
        .filter((question) => question.length > 0)
        .slice(0, 3),
      dm_draft: candidate.dm_draft.trim(),
    });

    if (candidates.length >= MAX_CANDIDATES) break;
  }

  return { candidates, caution: clamp(output.caution, 60) };
}

/**
 * モデルが返した slug を実際の先輩に解決する。
 *
 * 候補リストにない slug が返ったら、静かに1人目へフォールバックせず失敗させる。
 * 「信頼できる人を絞って出す」のが商品の核なので、根拠のない紹介が
 * 後輩の手元にそのまま届くほうが危ない。
 */
export function resolveSenpai(
  slug: string,
  senpais: readonly PromptSenpai[],
): PromptSenpai {
  const normalized = slug.trim().toLowerCase();
  const senpai = senpais.find((s) => s.slug.toLowerCase() === normalized);
  if (!senpai) {
    throw new AppError({
      status: 502,
      code: "unknown_senpai",
      userMessage:
        "AI が候補にいない先輩を返しました。もう一度実行してみてください。",
      message: `model returned unknown senpai slug: ${slug}`,
    });
  }
  return senpai;
}

/** 先輩を1〜3人にしぼって、質問案と申し込み文まで作る。 */
export async function generateMatch(request: MatchRequest): Promise<MatchResult> {
  const { junior, senpais, trusts, slots } = request;

  if (senpais.length === 0) {
    throw new AppError({
      status: 409,
      code: "empty_senpai_pool",
      userMessage:
        "いま話を聞ける先輩がいません。先輩の登録を待ってからもう一度お試しください。",
    });
  }

  const client = getAnthropicClient();
  const model = getModel();
  const startedAt = Date.now();

  let message;
  try {
    message = await client.beta.messages.parse({
      model,
      max_tokens: MAX_TOKENS,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      // 指示と先輩プールは後輩ごとに変わらない。キャッシュ可能な前半に置く。
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT,
          cache_control: { type: "ephemeral" },
        },
        {
          type: "text",
          text: `【先輩プール】\n${buildSenpaiPoolBlock(senpais)}`,
          cache_control: { type: "ephemeral" },
        },
      ],
      output_config: {
        effort: "medium",
        format: betaZodOutputFormat(matchOutputSchema),
      },
      messages: [{ role: "user", content: buildUserPrompt({ junior, trusts, slots }) }],
    });
  } catch (error) {
    throw toAppError(error);
  }

  if (message.stop_reason === "refusal") {
    throw new AppError({
      status: 422,
      code: "refusal",
      userMessage:
        "AI がこの内容の生成を断りました。聞きたいことの書き方を見直してください。",
      message: `refusal: ${message.stop_details?.category ?? "unknown"}`,
    });
  }

  if (!message.parsed_output) {
    throw new AppError({
      status: 502,
      code: "unparsable_output",
      userMessage: "生成結果を読み取れませんでした。もう一度実行してください。",
      message: `parsed_output was null (stop_reason: ${message.stop_reason})`,
    });
  }

  const output = normalizeOutput(message.parsed_output);

  if (output.candidates.length === 0) {
    throw new AppError({
      status: 502,
      code: "no_candidate",
      userMessage: "候補を1人も選べませんでした。もう一度実行してください。",
      message: "model returned an empty candidate list",
    });
  }

  const candidates = output.candidates.map((candidate) => ({
    senpai: resolveSenpai(candidate.senpai_slug, senpais),
    reason: candidate.reason,
    questions: candidate.questions,
    dmDraft: candidate.dm_draft,
  }));

  return {
    candidates,
    caution: output.caution,
    usage: {
      model: message.model,
      inputTokens: message.usage.input_tokens,
      outputTokens: message.usage.output_tokens,
      latencyMs: Date.now() - startedAt,
    },
  };
}

/** SDK の例外を、画面に出せるメッセージ付きの AppError に変換する。 */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  if (error instanceof Anthropic.AuthenticationError) {
    return new AppError({
      status: 503,
      code: "auth_error",
      userMessage: "API キーが無効です。サーバーの設定を確認してください。",
      cause: error,
    });
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new AppError({
      status: 429,
      code: "rate_limited",
      userMessage: "混み合っています。少し待ってからもう一度実行してください。",
      cause: error,
    });
  }
  if (error instanceof Anthropic.APIConnectionTimeoutError) {
    return new AppError({
      status: 504,
      code: "timeout",
      userMessage: "生成に時間がかかりすぎました。もう一度実行してください。",
      cause: error,
    });
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return new AppError({
      status: 502,
      code: "connection_error",
      userMessage: "AI に接続できませんでした。通信環境を確認してください。",
      cause: error,
    });
  }
  if (error instanceof Anthropic.APIError) {
    return new AppError({
      status: 502,
      code: "api_error",
      userMessage: "AI の呼び出しに失敗しました。もう一度実行してください。",
      message: `Anthropic API error ${error.status}: ${error.message}`,
      cause: error,
    });
  }

  return new AppError({
    status: 500,
    code: "unexpected",
    userMessage: "生成に失敗しました。もう一度実行してください。",
    cause: error,
  });
}
