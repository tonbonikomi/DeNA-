import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppError } from "@/lib/errors";
import type { PromptCompany } from "@/lib/prompt";

const parse = vi.fn();

// Anthropic クライアントを丸ごと差し替える。API キー無しでも
// generateMatch の分岐(拒否・パース失敗・未知の slug)を通せるようにする。
vi.mock("@/lib/anthropic", () => ({
  getAnthropicClient: () => ({ beta: { messages: { parse } } }),
}));

const { generateMatch } = await import("@/lib/matching");

const COMPANIES: PromptCompany[] = [
  {
    slug: "anchor",
    name: "Anchor.",
    area: "京都",
    work: "SNSマーケ",
    hours: "週8h〜",
    wage: "時給1,200円",
    note: "",
  },
];

const STUDENT = {
  studentName: "まなみ",
  dmText: "ちょっと興味あるかも",
  circle: "テニサー 週2",
  baito: "塾講師 週3",
  freeTime: "週8時間くらい",
  memo: "",
};

function okMessage(overrides: Record<string, unknown> = {}) {
  return {
    model: "claude-opus-5",
    stop_reason: "end_turn",
    stop_details: null,
    usage: { input_tokens: 1200, output_tokens: 300 },
    parsed_output: {
      company_slug: "anchor",
      reason: "テニサーとバイトの合間に週8hで入れるため",
      dm_reply: "おつかれ〜!前に言ってたやつ、たぶん合いそうなとこあるよ。",
      caution: "時給より雰囲気を先に伝える",
      basics: [
        { q: "バイトと何が違う?", a: "考えるところからやる感じ。" },
        { q: "意識高い人ばかり?", a: "そんなことないよ。" },
        { q: "途中でやめられる?", a: "やめられる。テスト期間は休めるよ。" },
      ],
    },
    ...overrides,
  };
}

describe("generateMatch", () => {
  beforeEach(() => {
    parse.mockReset();
  });

  it("returns the resolved company and normalized output", async () => {
    parse.mockResolvedValue(okMessage());

    const result = await generateMatch({
      student: STUDENT,
      companies: COMPANIES,
      slots: ["8/31(月) 12:15〜12:30"],
    });

    expect(result.company.name).toBe("Anchor.");
    expect(result.output.company_slug).toBe("anchor");
    expect(result.output.basics).toHaveLength(3);
    expect(result.usage).toMatchObject({
      model: "claude-opus-5",
      inputTokens: 1200,
      outputTokens: 300,
    });
    expect(result.usage.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it("sends the pool, the slots and a structured output format", async () => {
    parse.mockResolvedValue(okMessage());

    await generateMatch({
      student: STUDENT,
      companies: COMPANIES,
      slots: ["8/31(月) 12:15〜12:30"],
    });

    const params = parse.mock.calls[0]?.[0];
    expect(params.output_config.format).toBeDefined();
    expect(params.fallbacks).toBe("default");
    expect(params.betas).toContain("server-side-fallback-2026-07-01");
    // 指示は毎回同じなので、キャッシュ可能な system 側に置いている。
    expect(params.system[0].cache_control).toEqual({ type: "ephemeral" });
    expect(params.messages[0].content).toContain("slug: anchor");
    expect(params.messages[0].content).toContain("8/31(月) 12:15〜12:30");
  });

  it("refuses to run against an empty pool", async () => {
    await expect(
      generateMatch({ student: STUDENT, companies: [], slots: [] }),
    ).rejects.toMatchObject({ code: "empty_company_pool", status: 409 });
    expect(parse).not.toHaveBeenCalled();
  });

  it("surfaces a safety refusal instead of reading the content", async () => {
    parse.mockResolvedValue(
      okMessage({
        stop_reason: "refusal",
        stop_details: { type: "refusal", category: "cyber" },
        parsed_output: null,
      }),
    );

    await expect(
      generateMatch({ student: STUDENT, companies: COMPANIES, slots: [] }),
    ).rejects.toMatchObject({ code: "refusal", status: 422 });
  });

  it("fails when the response could not be parsed", async () => {
    parse.mockResolvedValue(okMessage({ parsed_output: null }));

    await expect(
      generateMatch({ student: STUDENT, companies: COMPANIES, slots: [] }),
    ).rejects.toMatchObject({ code: "unparsable_output", status: 502 });
  });

  it("fails loudly when the model invents a company", async () => {
    parse.mockResolvedValue(
      okMessage({
        parsed_output: { ...okMessage().parsed_output, company_slug: "ghost-inc" },
      }),
    );

    await expect(
      generateMatch({ student: STUDENT, companies: COMPANIES, slots: [] }),
    ).rejects.toMatchObject({ code: "unknown_company" });
  });

  it("maps SDK failures to a message the console can display", async () => {
    parse.mockRejectedValue(new Error("socket hang up"));

    const error = await generateMatch({
      student: STUDENT,
      companies: COMPANIES,
      slots: [],
    }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).userMessage).toBe(
      "生成に失敗しました。もう一度実行してください。",
    );
  });
});
