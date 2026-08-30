import { NextResponse } from "next/server";
import { z } from "zod";

import { isDatabaseNotReady } from "./db";
import { AppError } from "./errors";

export interface ApiErrorBody {
  error: { code: string; message: string };
}

/** 例外を JSON レスポンスに変換する。想定外のものはログに残して 500 にする。 */
export function errorResponse(error: unknown): NextResponse<ApiErrorBody> {
  if (error instanceof AppError) {
    if (error.status >= 500) {
      console.error(`[${error.code}]`, error.message, error.cause ?? "");
    }
    return NextResponse.json(
      { error: { code: error.code, message: error.userMessage } },
      { status: error.status },
    );
  }

  // 初回起動で `npm run setup` を忘れているケース。原因が分かる文言に変える。
  if (isDatabaseNotReady(error)) {
    return NextResponse.json(
      {
        error: {
          code: "database_not_ready",
          message:
            "データベースが未作成です。サーバーを止めて `npm run setup` を実行してください。",
        },
      },
      { status: 503 },
    );
  }

  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: { code: "invalid_input", message: firstIssueMessage(error) } },
      { status: 400 },
    );
  }

  console.error("[unexpected]", error);
  return NextResponse.json(
    {
      error: {
        code: "unexpected",
        message: "サーバーでエラーが発生しました。もう一度お試しください。",
      },
    },
    { status: 500 },
  );
}

/** バリデーションエラーは最初の1件だけ見せる。相談役は原因が1行で分かればよい。 */
export function firstIssueMessage(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "入力内容を確認してください。";
  const path = issue.path.join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
}

/** リクエストボディを読んで検証する。JSON でない場合も 400 に落とす。 */
export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new AppError({
      status: 400,
      code: "invalid_json",
      userMessage: "リクエストの形式が不正です。",
    });
  }
  return schema.parse(raw);
}
