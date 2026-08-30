import { describe, expect, it } from "vitest";

import {
  buildApplicationDraft,
  buildTrustLine,
  clamp,
  initial,
  orPlaceholder,
  type DraftInput,
} from "@/lib/format";

const BASE: DraftInput = {
  juniorName: "まなみ",
  senpaiName: "三上",
  traits: [],
  mutuals: [],
  isFriend: false,
  canTell: "サークルとの両立の仕方",
  wantToKnow: "選考どうでしたか?",
  giveBack: "",
};

describe("buildApplicationDraft", () => {
  it("names both people and quotes what the senpai offered", () => {
    const draft = buildApplicationDraft(BASE);
    expect(draft).toContain("三上さん、はじめまして!まなみです。");
    expect(draft).toContain("サークルとの両立の仕方");
    expect(draft).toContain("選考どうでしたか?");
  });

  it("mentions mutual friends when there are any", () => {
    const draft = buildApplicationDraft({ ...BASE, mutuals: ["さくら", "大河内"] });
    expect(draft).toContain("さくら・大河内さんとつながっていて");
  });

  it("falls back to shared traits when there is no mutual friend", () => {
    const draft = buildApplicationDraft({ ...BASE, traits: ["同じ経済学部", "1コ上"] });
    expect(draft).toContain("同じ経済学部・1コ上で");
  });

  it("prefers the connection over the traits", () => {
    const draft = buildApplicationDraft({
      ...BASE,
      mutuals: ["さくら"],
      traits: ["同じ経済学部"],
    });
    expect(draft).toContain("さくらさんとつながっていて");
    expect(draft).not.toContain("同じ経済学部で、勝手に");
  });

  it("never invents a connection that does not exist", () => {
    // つながっていないのに「〇〇さんの紹介で」と書くと、送った後輩が気まずくなる。
    const draft = buildApplicationDraft(BASE);
    expect(draft).not.toContain("つながっていて");
    expect(draft).not.toContain("勝手に近さを感じて");
  });

  it("uses a different opener for someone already a friend", () => {
    const draft = buildApplicationDraft({ ...BASE, isFriend: true, mutuals: ["さくら"] });
    expect(draft).toContain("前に少し話したことがある");
  });

  it("adds the give-back only when the junior wrote one", () => {
    expect(buildApplicationDraft(BASE)).not.toContain("かわりに");
    expect(
      buildApplicationDraft({ ...BASE, giveBack: "同じ学部の友達に声かけます" }),
    ).toContain("かわりに、同じ学部の友達に声かけます。");
  });

  it("still produces a sendable message when the senpai wrote nothing", () => {
    const draft = buildApplicationDraft({ ...BASE, canTell: "", wantToKnow: "" });
    expect(draft).toContain("15分だけ話を聞かせてもらえませんか?");
    expect(draft).not.toContain("「」");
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
