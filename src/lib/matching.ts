import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { getAnthropicClient } from "./anthropic";
import { getModel } from "./env";
import { AppError } from "./errors";
import { clamp } from "./format";
import {
  SYSTEM_PROMPT,
  buildUserPrompt,
  type PromptCompany,
  type PromptStudent,
} from "./prompt";
import { matchOutputSchema, type MatchOutput } from "./schemas";

/**
 * `fallbacks: "default"` は、安全性分類器がリクエストを拒否したときに
 * Anthropic 側で別モデルに回してくれる。拒否がそのまま失敗になるのを防ぐ。
 */
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

/** 出力は短い。thinking と本文を合わせても十分収まる余裕を取る。 */
const MAX_TOKENS = 8_000;

export interface MatchRequest {
  student: PromptStudent;
  companies: readonly PromptCompany[];
  slots: readonly string[];
}

export interface MatchResult {
  output: MatchOutput;
  /** 選ばれた企業。プールの中から解決済みであることが保証される。 */
  company: PromptCompany;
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
 * ここでも切り詰める。basics はちょうど3件に揃える。
 */
export function normalizeOutput(output: MatchOutput): MatchOutput {
  return {
    company_slug: output.company_slug.trim(),
    reason: clamp(output.reason, 100),
    dm_reply: output.dm_reply.trim(),
    caution: clamp(output.caution, 60),
    basics: output.basics
      .slice(0, 3)
      .map((basic) => ({ q: clamp(basic.q, 24), a: clamp(basic.a, 120) }))
      .filter((basic) => basic.q.length > 0 && basic.a.length > 0),
  };
}

/**
 * モデルが返した slug を実際の企業に解決する。
 *
 * 候補リストにない slug が返ったら、静かに1社目へフォールバックせず失敗させる。
 * 「候補は1社だけ」という商品の核なので、間違った紹介文が相談役の手元に
 * そのまま届くほうが危ない。
 */
export function resolveCompany(
  slug: string,
  companies: readonly PromptCompany[],
): PromptCompany {
  const normalized = slug.trim().toLowerCase();
  const company = companies.find((c) => c.slug.toLowerCase() === normalized);
  if (!company) {
    throw new AppError({
      status: 502,
      code: "unknown_company",
      userMessage:
        "AI が候補リストにない企業を返しました。もう一度実行してみてください。",
      message: `model returned unknown company slug: ${slug}`,
    });
  }
  return company;
}

/** 1社しぼって返信文まで作る。 */
export async function generateMatch(request: MatchRequest): Promise<MatchResult> {
  const { student, companies, slots } = request;

  if (companies.length === 0) {
    throw new AppError({
      status: 409,
      code: "empty_company_pool",
      userMessage:
        "候補企業プールが空です。先に企業を1社以上登録してください。",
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
      // 指示と企業プールは相談ごとに変わらない。キャッシュ可能な前半に置く。
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      output_config: {
        effort: "medium",
        format: betaZodOutputFormat(matchOutputSchema),
      },
      messages: [
        { role: "user", content: buildUserPrompt({ student, companies, slots }) },
      ],
    });
  } catch (error) {
    throw toAppError(error);
  }

  if (message.stop_reason === "refusal") {
    throw new AppError({
      status: 422,
      code: "refusal",
      userMessage:
        "AI がこの内容の生成を断りました。DM本文やメモの表現を見直してください。",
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
  const company = resolveCompany(output.company_slug, companies);

  return {
    output: { ...output, company_slug: company.slug },
    company,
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
