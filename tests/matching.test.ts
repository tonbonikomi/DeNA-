import { describe, expect, it } from "vitest";

import { AppError } from "@/lib/errors";
import { normalizeOutput, resolveCompany } from "@/lib/matching";
import { buildUserPrompt, type PromptCompany } from "@/lib/prompt";
import { matchOutputSchema } from "@/lib/schemas";

const COMPANIES: PromptCompany[] = [
  {
    slug: "anchor",
    name: "Anchor.",
    area: "京都・リモート可",
    work: "SNSマーケ",
    hours: "週8h〜",
    wage: "時給1,200円",
    note: "未経験前提",
  },
  {
    slug: "manabiba",
    name: "まなびば",
    area: "大阪・週1出社",
    work: "営業同行",
    hours: "週6h〜",
    wage: "時給1,150円",
    note: "",
  },
];

describe("resolveCompany", () => {
  it("resolves a slug from the pool", () => {
    expect(resolveCompany("manabiba", COMPANIES).name).toBe("まなびば");
  });

  it("tolerates whitespace and casing", () => {
    expect(resolveCompany("  Anchor  ", COMPANIES).slug).toBe("anchor");
  });

  it("fails loudly instead of silently picking the first company", () => {
    // 「候補は1社だけ」が商品の核なので、黙って別の企業に差し替えない。
    expect(() => resolveCompany("does-not-exist", COMPANIES)).toThrowError(AppError);
    try {
      resolveCompany("does-not-exist", COMPANIES);
    } catch (error) {
      expect((error as AppError).code).toBe("unknown_company");
      expect((error as AppError).status).toBe(502);
    }
  });
});

describe("normalizeOutput", () => {
  it("trims, clamps and keeps at most three basics", () => {
    const normalized = normalizeOutput({
      company_slug: "  anchor  ",
      reason: "あ".repeat(200),
      dm_reply: "  返信文  ",
      caution: "い".repeat(90),
      basics: [
        { q: "う".repeat(40), a: "え".repeat(200) },
        { q: "q2", a: "a2" },
        { q: "q3", a: "a3" },
        { q: "q4", a: "a4" },
      ],
    });

    expect(normalized.company_slug).toBe("anchor");
    expect(normalized.reason).toHaveLength(100);
    expect(normalized.dm_reply).toBe("返信文");
    expect(normalized.caution).toHaveLength(60);
    expect(normalized.basics).toHaveLength(3);
    expect(normalized.basics[0]?.q).toHaveLength(24);
    expect(normalized.basics[0]?.a).toHaveLength(120);
  });

  it("drops basics that came back empty", () => {
    const normalized = normalizeOutput({
      company_slug: "anchor",
      reason: "r",
      dm_reply: "d",
      caution: "c",
      basics: [
        { q: "  ", a: "答え" },
        { q: "疑問", a: "答え" },
      ],
    });

    expect(normalized.basics).toEqual([{ q: "疑問", a: "答え" }]);
  });
});

describe("buildUserPrompt", () => {
  const student = {
    studentName: "まなみ",
    dmText: "ちょっと興味あるかも",
    circle: "テニサー 週2",
    baito: "",
    freeTime: "週8時間くらい",
    memo: "",
  };

  it("includes every company slug so the model can only pick from the pool", () => {
    const prompt = buildUserPrompt({
      student,
      companies: COMPANIES,
      slots: ["8/31(月) 12:15〜12:30"],
    });

    for (const company of COMPANIES) {
      expect(prompt).toContain(`slug: ${company.slug}`);
    }
  });

  it("marks blank answers rather than leaving holes in the prompt", () => {
    const prompt = buildUserPrompt({ student, companies: COMPANIES, slots: [] });

    expect(prompt).toContain("バイト: (未入力)");
    expect(prompt).toContain("メモ: (特になし)");
    expect(prompt).toContain("部活・サークル: テニサー 週2");
  });

  it("passes the interview slots through verbatim", () => {
    const prompt = buildUserPrompt({
      student,
      companies: COMPANIES,
      slots: ["8/31(月) 12:15〜12:30", "9/1(火) 21:00〜21:15"],
    });

    expect(prompt).toContain("8/31(月) 12:15〜12:30 / 9/1(火) 21:00〜21:15");
  });
});

describe("matchOutputSchema", () => {
  it("rejects a payload missing the chosen company", () => {
    const result = matchOutputSchema.safeParse({
      reason: "r",
      dm_reply: "d",
      caution: "c",
      basics: [],
    });
    expect(result.success).toBe(false);
  });
});
