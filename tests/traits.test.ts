import { describe, expect, it } from "vitest";

import { gradeNumber, looselyMatches, sharedTraits } from "@/lib/traits";

const JUNIOR = {
  university: "京都大学",
  faculty: "経済学部",
  grade: "3回生",
  circle: "テニサー 週2",
  baito: "塾講師 週3",
};

describe("looselyMatches", () => {
  it("matches when one side is written as part of the other", () => {
    expect(looselyMatches("テニサー 週2", "テニサー")).toBe(true);
  });

  it("ignores width and case differences", () => {
    expect(looselyMatches("ＩＴ", "it")).toBe(true);
  });

  it("does not match on a single character", () => {
    // 「部」だけで一致させると、無関係な部活どうしが共通点になってしまう。
    expect(looselyMatches("部", "サッカー部")).toBe(false);
  });

  it("does not match unrelated values", () => {
    expect(looselyMatches("テニサー", "軽音サークル")).toBe(false);
  });
});

describe("gradeNumber", () => {
  it.each([
    ["3回生", 3],
    ["B2", 2],
    ["4年", 4],
    ["３回生", 3],
  ])("reads %s as %i", (input, expected) => {
    expect(gradeNumber(input)).toBe(expected);
  });

  it("returns null when there is no grade", () => {
    expect(gradeNumber("")).toBeNull();
    expect(gradeNumber("学部生")).toBeNull();
  });
});

describe("sharedTraits", () => {
  it("finds every axis that actually matches", () => {
    const badges = sharedTraits(JUNIOR, {
      university: "京都大学",
      faculty: "経済学部",
      grade: "4回生",
      circle: "テニスサークル",
      baito: "塾講師",
    });
    expect(badges).toContain("同じ経済学部");
    expect(badges).toContain("バイトが同じ系統");
    expect(badges).toContain("同じ京都大学");
    expect(badges).toContain("1コ上");
  });

  it("puts the strongest signal first", () => {
    const badges = sharedTraits(JUNIOR, {
      university: "京都大学",
      faculty: "経済学部",
      grade: "4回生",
      circle: "",
      baito: "",
    });
    expect(badges[0]).toBe("同じ経済学部");
  });

  it("returns nothing when nothing matches", () => {
    expect(
      sharedTraits(JUNIOR, {
        university: "大阪大学",
        faculty: "工学部",
        grade: "",
        circle: "軽音サークル",
        baito: "飲食",
      }),
    ).toEqual([]);
  });

  it("never claims a shared trait from two blank fields", () => {
    const blank = { university: "", faculty: "", grade: "", circle: "", baito: "" };
    expect(sharedTraits(blank, blank)).toEqual([]);
  });

  it("does not call a senpai who is 3 years ahead a near-peer", () => {
    const badges = sharedTraits(JUNIOR, {
      university: "",
      faculty: "",
      grade: "6回生",
      circle: "",
      baito: "",
    });
    expect(badges).toEqual([]);
  });

  it("does not present a junior senpai as being ahead", () => {
    const badges = sharedTraits(JUNIOR, {
      university: "",
      faculty: "",
      grade: "1回生",
      circle: "",
      baito: "",
    });
    expect(badges).toEqual([]);
  });
});
