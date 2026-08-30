import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppError } from "@/lib/errors";
import type { PromptJunior, PromptSenpai } from "@/lib/prompt";

const parse = vi.fn();

// Anthropic クライアントを丸ごと差し替える。API キー無しでも
// generateMatch の分岐(拒否・パース失敗・未知の slug)を通せるようにする。
vi.mock("@/lib/anthropic", () => ({
  getAnthropicClient: () => ({ beta: { messages: { parse } } }),
}));

const { generateMatch } = await import("@/lib/matching");

const SENPAIS: PromptSenpai[] = [
  {
    slug: "s-mikami",
    name: "三上",
    university: "京都大学",
    faculty: "経済学部",
    grade: "4回生",
    circle: "テニスサークル",
    baito: "塾講師",
    companyName: "Anchor.",
    companyArea: "京都",
    role: "SNSマーケ",
    since: "2回の春から",
    weeklyHours: "週10h",
    selection: "面接1回だけ",
    headline: "意識高くないけど続いてます",
    canTell: "両立の仕方",
    wantBack: "友達にも紹介してほしい",
  },
];

const JUNIOR: PromptJunior = {
  studentName: "まなみ",
  university: "京都大学",
  faculty: "経済学部",
  grade: "3回生",
  circle: "テニサー 週2",
  baito: "塾講師 週3",
  freeTime: "週8時間",
  wantToKnow: "サークルと両立できる?",
  memo: "",
};

const TRUSTS = [
  { slug: "s-mikami", traits: ["同じ経済学部"], connection: "直接の友達" },
];

const SLOTS = ["9/1(月) 12:15〜12:30", "9/2(火) 21:00〜21:15"];

function request(overrides: Partial<Parameters<typeof generateMatch>[0]> = {}) {
  return {
    junior: JUNIOR,
    senpais: SENPAIS,
    trusts: TRUSTS,
    slots: SLOTS,
    ...overrides,
  };
}

function reply(parsedOutput: unknown, stopReason = "end_turn") {
  return {
    stop_reason: stopReason,
    parsed_output: parsedOutput,
    model: "claude-opus-5",
    usage: { input_tokens: 100, output_tokens: 50 },
  };
}

beforeEach(() => {
  parse.mockReset();
});

describe("generateMatch", () => {
  it("returns candidates resolved against the pool", async () => {
    parse.mockResolvedValue(
      reply({
        candidates: [
          {
            senpai_slug: "s-mikami",
            reason: "同じ経済学部で、サークルとの両立をやっている",
            questions: ["選考どうだった?", "週何時間?", "しんどい?"],
            dm_draft: "はじめまして!",
          },
        ],
        caution: "返事は数日かかることがあります",
      }),
    );

    const result = await generateMatch(request());

    expect(result.candidates).toHaveLength(1);
    const [first] = result.candidates;
    expect(first?.senpai.name).toBe("三上");
    expect(first?.questions).toHaveLength(3);
    expect(result.usage.model).toBe("claude-opus-5");
  });

  it("puts the stable instructions and pool in a cacheable system block", async () => {
    parse.mockResolvedValue(
      reply({
        candidates: [
          {
            senpai_slug: "s-mikami",
            reason: "同じ学部",
            questions: ["a", "b", "c"],
            dm_draft: "やあ",
          },
        ],
        caution: "",
      }),
    );

    await generateMatch(request());

    const call = parse.mock.calls[0]?.[0] as {
      system: { cache_control?: unknown }[];
      messages: unknown;
    };
    expect(call.system).toHaveLength(2);
    for (const block of call.system) {
      expect(block.cache_control).toEqual({ type: "ephemeral" });
    }
    // 後輩ごとに変わる情報は、キャッシュ対象の system に混ぜない。
    expect(JSON.stringify(call.system)).not.toContain("まなみ");
    expect(JSON.stringify(call.messages)).toContain("まなみ");
  });

  it("refuses to run with an empty senpai pool", async () => {
    await expect(generateMatch(request({ senpais: [] }))).rejects.toMatchObject({
      code: "empty_senpai_pool",
      status: 409,
    });
    expect(parse).not.toHaveBeenCalled();
  });

  it("surfaces a refusal as a 422 rather than a generic failure", async () => {
    parse.mockResolvedValue({
      ...reply(null, "refusal"),
      stop_details: { category: "safety" },
    });
    await expect(generateMatch(request())).rejects.toMatchObject({
      code: "refusal",
      status: 422,
    });
  });

  it("fails when the output could not be parsed", async () => {
    parse.mockResolvedValue(reply(null));
    await expect(generateMatch(request())).rejects.toMatchObject({
      code: "unparsable_output",
      status: 502,
    });
  });

  it("fails when the model picks someone outside the pool", async () => {
    parse.mockResolvedValue(
      reply({
        candidates: [
          {
            senpai_slug: "s-nobody",
            reason: "なんとなく",
            questions: ["a", "b", "c"],
            dm_draft: "やあ",
          },
        ],
        caution: "",
      }),
    );
    await expect(generateMatch(request())).rejects.toMatchObject({
      code: "unknown_senpai",
    });
  });

  it("fails when every candidate was dropped as unusable", async () => {
    parse.mockResolvedValue(reply({ candidates: [], caution: "" }));
    await expect(generateMatch(request())).rejects.toMatchObject({
      code: "no_candidate",
    });
  });

  it("wraps unexpected errors in an AppError with a readable message", async () => {
    parse.mockRejectedValue(new Error("boom"));
    const error = await generateMatch(request()).catch((caught) => caught);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).userMessage).toContain("もう一度");
  });
});
