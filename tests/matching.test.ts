import { describe, expect, it } from "vitest";

import { AppError } from "@/lib/errors";
import { MAX_CANDIDATES, normalizeOutput, resolveSenpai } from "@/lib/matching";
import type { PromptSenpai } from "@/lib/prompt";

function senpai(slug: string): PromptSenpai {
  return {
    slug,
    name: slug,
    university: "京都大学",
    faculty: "経済学部",
    grade: "4回生",
    circle: "",
    baito: "",
    companyName: "Anchor.",
    companyArea: "京都",
    role: "SNSマーケ",
    since: "",
    weeklyHours: "",
    selection: "",
    headline: "",
    canTell: "両立の仕方",
    wantBack: "",
  };
}

const POOL = [senpai("s-mikami"), senpai("s-sakura"), senpai("s-okouchi")];

function candidate(slug: string, overrides: Partial<{ reason: string; questions: string[]; dm: string }> = {}) {
  return {
    senpai_slug: slug,
    reason: overrides.reason ?? "同じ学部だから",
    questions: overrides.questions ?? ["選考どうだった?", "週何時間?", "しんどい?"],
    dm_draft: overrides.dm ?? "はじめまして!",
  };
}

describe("normalizeOutput", () => {
  it("keeps at most three candidates", () => {
    const output = normalizeOutput({
      candidates: [
        candidate("a"),
        candidate("b"),
        candidate("c"),
        candidate("d"),
      ],
      caution: "",
    });
    expect(output.candidates).toHaveLength(MAX_CANDIDATES);
    expect(output.candidates.map((c) => c.senpai_slug)).toEqual(["a", "b", "c"]);
  });

  it("drops a senpai the model listed twice", () => {
    const output = normalizeOutput({
      candidates: [candidate("s-mikami"), candidate("S-MIKAMI"), candidate("s-sakura")],
      caution: "",
    });
    expect(output.candidates.map((c) => c.senpai_slug)).toEqual([
      "s-mikami",
      "s-sakura",
    ]);
  });

  it("truncates overlong text instead of letting the UI break", () => {
    const output = normalizeOutput({
      candidates: [
        candidate("a", { reason: "あ".repeat(300), questions: ["い".repeat(100)] }),
      ],
      caution: "う".repeat(300),
    });
    expect(output.candidates[0]?.reason).toHaveLength(100);
    expect(output.candidates[0]?.questions[0]).toHaveLength(40);
    expect(output.caution).toHaveLength(60);
  });

  it("keeps at most three questions and drops empty ones", () => {
    const output = normalizeOutput({
      candidates: [
        candidate("a", { questions: ["  ", "選考は?", "稼働は?", "辞めた?", "続く?"] }),
      ],
      caution: "",
    });
    expect(output.candidates[0]?.questions).toEqual(["選考は?", "稼働は?", "辞めた?"]);
  });

  it("drops a candidate whose slug is blank", () => {
    const output = normalizeOutput({
      candidates: [candidate("   "), candidate("s-sakura")],
      caution: "",
    });
    expect(output.candidates.map((c) => c.senpai_slug)).toEqual(["s-sakura"]);
  });
});

describe("resolveSenpai", () => {
  it("resolves a slug regardless of case and padding", () => {
    expect(resolveSenpai("  S-Sakura ", POOL).slug).toBe("s-sakura");
  });

  it("fails loudly instead of silently substituting someone else", () => {
    // 別の先輩にすり替えて返すと、根拠のない紹介がそのまま後輩に届く。
    expect(() => resolveSenpai("s-unknown", POOL)).toThrow(AppError);
    try {
      resolveSenpai("s-unknown", POOL);
    } catch (error) {
      expect((error as AppError).code).toBe("unknown_senpai");
      expect((error as AppError).status).toBe(502);
    }
  });
});
