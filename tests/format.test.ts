import { describe, expect, it } from "vitest";

import { buildBasicsMessage, clamp, initial, orPlaceholder } from "@/lib/format";

describe("buildBasicsMessage", () => {
  it("formats Q&A pairs into a sendable DM", () => {
    const text = buildBasicsMessage([
      { q: "バイトと何が違う?", a: "決まった作業じゃなくて、考えるところからやる感じ。" },
      { q: "途中でやめられる?", a: "やめられる。テスト期間だけ休む人も普通にいるよ。" },
    ]);

    expect(text).toContain("Q. バイトと何が違う?");
    expect(text).toContain("→ 決まった作業じゃなくて");
    expect(text.startsWith("あと、よく聞かれる疑問だけ先に答えとくね!")).toBe(true);
    expect(text.endsWith("他にも気になることあったら普通に聞いて〜")).toBe(true);
  });

  it("returns an empty string when there is nothing to explain", () => {
    expect(buildBasicsMessage([])).toBe("");
  });
});

describe("orPlaceholder", () => {
  it.each([
    ["", "(未入力)"],
    ["   ", "(未入力)"],
    [undefined, "(未入力)"],
    [null, "(未入力)"],
    [" テニサー 週2 ", "テニサー 週2"],
  ])("maps %p to %p", (input, expected) => {
    expect(orPlaceholder(input)).toBe(expected);
  });
});

describe("initial", () => {
  it("takes the first character", () => {
    expect(initial("まなみ")).toBe("ま");
  });

  it("does not split a surrogate pair", () => {
    expect(initial("🐣たろう")).toBe("🐣");
  });

  it("falls back for an empty name", () => {
    expect(initial("   ")).toBe("?");
  });
});

describe("clamp", () => {
  it("leaves short text alone", () => {
    expect(clamp("みじかい", 10)).toBe("みじかい");
  });

  it("truncates with an ellipsis", () => {
    expect(clamp("あいうえおかきくけこ", 5)).toBe("あいうえ…");
  });
});
