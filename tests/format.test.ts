import { describe, expect, it } from "vitest";

import { buildQuestionsMessage, buildTrustLine, clamp, initial, orPlaceholder } from "@/lib/format";

describe("buildQuestionsMessage", () => {
  it("lists the questions under a lead-in line", () => {
    expect(buildQuestionsMessage(["選考どうだった?", "週何時間?"])).toBe(
      "聞きたいのはこのあたりです!\n・選考どうだった?\n・週何時間?",
    );
  });

  it("returns an empty string when there is nothing to ask", () => {
    expect(buildQuestionsMessage([])).toBe("");
    expect(buildQuestionsMessage(["  "])).toBe("");
  });
});

describe("buildTrustLine", () => {
  it("joins badges and the connection into one line", () => {
    expect(buildTrustLine(["同じ経済学部", "1コ上"], "直接の友達")).toBe(
      "同じ経済学部 / 1コ上 / 直接の友達",
    );
  });

  it("skips blanks instead of leaving dangling separators", () => {
    expect(buildTrustLine([], "直接の友達")).toBe("直接の友達");
    expect(buildTrustLine(["同じ学部"], "")).toBe("同じ学部");
  });
});

describe("orPlaceholder", () => {
  it.each([undefined, null, "", "   "])("replaces %p", (value) => {
    expect(orPlaceholder(value)).toBe("(未入力)");
  });

  it("keeps a real value, trimmed", () => {
    expect(orPlaceholder("  週10h ")).toBe("週10h");
  });
});

describe("initial", () => {
  it("takes the first character", () => {
    expect(initial("三上")).toBe("三");
  });

  it("does not split an emoji in half", () => {
    expect(initial("😀まなみ")).toBe("😀");
  });

  it("falls back for an empty name", () => {
    expect(initial("  ")).toBe("?");
  });
});

describe("clamp", () => {
  it("leaves short text alone", () => {
    expect(clamp("短い", 10)).toBe("短い");
  });

  it("marks truncation with an ellipsis and respects the limit", () => {
    const result = clamp("あ".repeat(20), 10);
    expect(result).toHaveLength(10);
    expect(result.endsWith("…")).toBe(true);
  });
});
