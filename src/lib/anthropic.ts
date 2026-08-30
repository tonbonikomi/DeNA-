import Anthropic from "@anthropic-ai/sdk";

import { getAnthropicApiKey } from "./env";
import { AppError } from "./errors";

let cached: Anthropic | undefined;

/**
 * Anthropic クライアント。プロセス内で使い回す。
 *
 * API キーはサーバー側だけで読む。ブラウザから直接 api.anthropic.com を叩くと
 * キーが露出するうえ CORS でも落ちるため、呼び出しは必ずこの層を通す。
 */
export function getAnthropicClient(): Anthropic {
  const apiKey = getAnthropicApiKey();
  if (!apiKey) {
    throw new AppError({
      status: 503,
      code: "missing_api_key",
      userMessage:
        "AI の設定が未完了です。サーバーの ANTHROPIC_API_KEY を設定してください。",
      message: "ANTHROPIC_API_KEY is not set",
    });
  }

  if (!cached) {
    cached = new Anthropic({ apiKey, maxRetries: 2, timeout: 90_000 });
  }
  return cached;
}
