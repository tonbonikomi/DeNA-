import { describe, expect, it } from "vitest";

import {
  DEGREE_FRIEND,
  DEGREE_MUTUAL,
  DEGREE_NONE,
  buildAdjacency,
  connectionBetween,
  connectionLabel,
  normalizePersonKey,
  parseNameList,
} from "@/lib/graph";

describe("normalizePersonKey", () => {
  it("treats spacing variations as the same person", () => {
    expect(normalizePersonKey("田中 ゆうき")).toBe(
      normalizePersonKey("田中　ゆうき"),
    );
    expect(normalizePersonKey("田中ゆうき")).toBe(normalizePersonKey("田中 ゆうき"));
  });

  it("folds width and case so ASCII nicknames match", () => {
    expect(normalizePersonKey("Ｍａｎａｍｉ")).toBe(normalizePersonKey("manami"));
  });

  it("returns an empty key for input that is only spacing", () => {
    expect(normalizePersonKey("　 ")).toBe("");
  });
});

describe("parseNameList", () => {
  it("splits on commas, 読点 and newlines", () => {
    expect(parseNameList("三上, 大河内、さくら\nゆうた")).toEqual([
      "三上",
      "大河内",
      "さくら",
      "ゆうた",
    ]);
  });

  it("drops duplicates that differ only in spacing", () => {
    expect(parseNameList("三上, 三 上, さくら")).toEqual(["三上", "さくら"]);
  });

  it("keeps the list bounded", () => {
    const raw = Array.from({ length: 40 }, (_, i) => `friend${i}`).join(",");
    expect(parseNameList(raw, 5)).toHaveLength(5);
  });
});

describe("connectionBetween", () => {
  // a — b — c,  a — d,  b — d
  const adjacency = buildAdjacency([
    { aId: "a", bId: "b" },
    { aId: "b", bId: "c" },
    { aId: "a", bId: "d" },
    { aId: "b", bId: "d" },
  ]);

  it("reports a direct friend", () => {
    expect(connectionBetween(adjacency, "a", "b")).toEqual({
      degree: DEGREE_FRIEND,
      mutualIds: [],
    });
  });

  it("reports mutual friends for a friend of a friend", () => {
    const result = connectionBetween(adjacency, "a", "c");
    expect(result.degree).toBe(DEGREE_MUTUAL);
    expect(result.mutualIds).toEqual(["b"]);
  });

  it("does not reach three hops away", () => {
    const chain = buildAdjacency([
      { aId: "a", bId: "b" },
      { aId: "b", bId: "c" },
      { aId: "c", bId: "e" },
    ]);
    expect(connectionBetween(chain, "a", "e").degree).toBe(DEGREE_NONE);
  });

  it("returns no connection for unknown or identical people", () => {
    expect(connectionBetween(adjacency, "a", "zzz").degree).toBe(DEGREE_NONE);
    expect(connectionBetween(adjacency, "a", "a").degree).toBe(DEGREE_NONE);
  });

  it("ignores self-loops when building the graph", () => {
    const withLoop = buildAdjacency([{ aId: "a", bId: "a" }]);
    expect(withLoop.has("a")).toBe(false);
  });
});

describe("connectionLabel", () => {
  it("names up to two mutual friends", () => {
    expect(connectionLabel(DEGREE_MUTUAL, ["三上", "さくら"])).toBe(
      "三上・さくらさんが共通の友達",
    );
  });

  it("summarises the rest once there are more than two", () => {
    expect(connectionLabel(DEGREE_MUTUAL, ["三上", "さくら", "大河内", "ゆうた"])).toBe(
      "三上・さくら ほか2人が共通の友達",
    );
  });

  it("has a label for each degree", () => {
    expect(connectionLabel(DEGREE_FRIEND, [])).toBe("直接の友達");
    expect(connectionLabel(DEGREE_NONE, [])).toBe("直接のつながりはなし");
  });
});
