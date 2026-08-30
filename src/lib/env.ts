/**
 * Server-side environment access.
 *
 * Every value is read lazily so that importing this module never throws at build
 * time — a missing API key must surface as a handled 503 on the one route that
 * needs it, not as a crash on every page.
 */

/** Default model for matching. Overridable with ANTHROPIC_MODEL. */
export const DEFAULT_MODEL = "claude-opus-5";

export function getAnthropicApiKey(): string | undefined {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  return key ? key : undefined;
}

export function getModel(): string {
  return process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL;
}

/** When set, the console is protected with HTTP Basic auth. */
export function getConsolePassword(): string | undefined {
  const password = process.env.CONSOLE_PASSWORD?.trim();
  return password ? password : undefined;
}
