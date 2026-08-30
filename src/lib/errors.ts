/** アプリ固有のエラー。HTTP ステータスと、そのまま画面に出せる日本語を持つ。 */
export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  /** 画面にそのまま表示してよいメッセージ。内部情報は入れない。 */
  readonly userMessage: string;

  constructor(options: {
    status: number;
    code: string;
    userMessage: string;
    message?: string;
    cause?: unknown;
  }) {
    super(options.message ?? options.userMessage, { cause: options.cause });
    this.name = "AppError";
    this.status = options.status;
    this.code = options.code;
    this.userMessage = options.userMessage;
  }
}

export const errors = {
  notFound: (what: string) =>
    new AppError({
      status: 404,
      code: "not_found",
      userMessage: `${what}が見つかりませんでした。`,
    }),
  invalidInput: (userMessage = "入力内容を確認してください。") =>
    new AppError({ status: 400, code: "invalid_input", userMessage }),
  conflict: (userMessage: string) =>
    new AppError({ status: 409, code: "conflict", userMessage }),
} as const;
