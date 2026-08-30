import { describe, expect, it } from "vitest";

import type { SenpaiListItemDTO } from "@/lib/dto";
import { DEGREE_FRIEND, DEGREE_MUTUAL, DEGREE_NONE } from "@/lib/graph";
import { buildSenpaiList, industriesOf, isClose } from "@/lib/listing";
import { closenessScore } from "@/lib/rank";
import { senpaiQuerySchema, type SenpaiQuery } from "@/lib/schemas";

function item(
  name: string,
  overrides: Partial<{
    traits: string[];
    mutuals: string[];
    degree: SenpaiListItemDTO["degree"];
    industry: string;
    companyId: string;
    role: string;
    canTell: string;
  }> = {},
): SenpaiListItemDTO {
  return {
    senpai: {
      id: name,
      slug: name,
      name,
      university: "京都大学",
      faculty: "経済学部",
      grade: "4回生",
      circle: "",
      baito: "",
      company: {
        id: overrides.companyId ?? "c1",
        slug: "anchor",
        name: "Anchor.",
        industry: overrides.industry ?? "マーケティング",
        area: "京都",
        work: "SNSマーケ",
        hours: "週8h〜",
        wage: "時給1,200円",
        note: "",
        active: true,
      },
      role: overrides.role ?? "SNSマーケ",
      since: "",
      weeklyHours: "週10h",
      selection: "",
      headline: "",
      canTell: overrides.canTell ?? "両立の仕方",
      wantBack: "",
      accepting: true,
      capacity: 2,
    },
    traits: overrides.traits ?? [],
    mutuals: overrides.mutuals ?? [],
    degree: overrides.degree ?? DEGREE_NONE,
    connection: "",
    score: 0,
    appliedStatus: null,
  };
}

const DEFAULT_QUERY: SenpaiQuery = senpaiQuerySchema.parse({});

function query(overrides: Partial<SenpaiQuery> = {}): SenpaiQuery {
  return { ...DEFAULT_QUERY, ...overrides };
}

describe("closenessScore", () => {
  it("puts a direct friend above a friend of a friend", () => {
    expect(closenessScore({ degree: DEGREE_FRIEND, mutualCount: 0, traitCount: 0 })).toBe(
      100,
    );
    expect(closenessScore({ degree: DEGREE_MUTUAL, mutualCount: 0, traitCount: 0 })).toBe(
      50,
    );
  });

  it("counts shared traits", () => {
    expect(closenessScore({ degree: DEGREE_NONE, mutualCount: 0, traitCount: 3 })).toBe(
      30,
    );
  });

  it("caps the bonus so a pile of mutual friends cannot outweigh being one", () => {
    const many = closenessScore({ degree: DEGREE_MUTUAL, mutualCount: 50, traitCount: 0 });
    expect(many).toBe(70);
    expect(many).toBeLessThan(
      closenessScore({ degree: DEGREE_FRIEND, mutualCount: 0, traitCount: 0 }),
    );
  });

  it("gives nothing for a stranger with nothing in common", () => {
    expect(closenessScore({ degree: DEGREE_NONE, mutualCount: 0, traitCount: 0 })).toBe(0);
  });
});

describe("buildSenpaiList", () => {
  const items = [
    item("さくら"),
    item("大河内", { degree: DEGREE_MUTUAL, mutuals: ["三上"] }),
    item("三上", { degree: DEGREE_FRIEND, traits: ["同じ経済学部"] }),
  ];

  it("sorts by closeness, strongest first", () => {
    const result = buildSenpaiList(items, query());
    expect(result.map((r) => r.senpai.name)).toEqual(["三上", "大河内", "さくら"]);
  });

  it("keeps the given order when sorting by newest", () => {
    const result = buildSenpaiList(items, query({ sort: "newest" }));
    expect(result.map((r) => r.senpai.name)).toEqual(["さくら", "大河内", "三上"]);
  });

  it("exposes the score it sorted by", () => {
    const [first] = buildSenpaiList(items, query());
    expect(first?.score).toBe(110);
  });

  it("searches across everything shown on the card", () => {
    const pool = [
      item("三上", { canTell: "サークルとの両立" }),
      item("さくら", { role: "キャリア面談の運営", canTell: "文系の探し方" }),
    ];
    expect(
      buildSenpaiList(pool, query({ q: "両立" })).map((r) => r.senpai.name),
    ).toEqual(["三上"]);
    expect(
      buildSenpaiList(pool, query({ q: "キャリア" })).map((r) => r.senpai.name),
    ).toEqual(["さくら"]);
  });

  it("ignores width and case when searching", () => {
    const pool = [item("三上", { canTell: "IT業界の話" })];
    expect(buildSenpaiList(pool, query({ q: "ｉｔ" }))).toHaveLength(1);
  });

  it("filters by industry and by company", () => {
    const pool = [
      item("三上", { industry: "マーケティング", companyId: "c1" }),
      item("さくら", { industry: "人材", companyId: "c2" }),
    ];
    expect(
      buildSenpaiList(pool, query({ industry: "人材" })).map((r) => r.senpai.name),
    ).toEqual(["さくら"]);
    expect(
      buildSenpaiList(pool, query({ companyId: "c1" })).map((r) => r.senpai.name),
    ).toEqual(["三上"]);
  });

  it("can hide senpai with no shared trait and no connection", () => {
    const result = buildSenpaiList(items, query({ closeOnly: true }));
    expect(result.map((r) => r.senpai.name)).toEqual(["三上", "大河内"]);
  });

  it("returns nothing rather than falling back to everyone", () => {
    // 0件のときに全件へ戻すと、絞り込んだつもりの学生が混乱する。
    expect(buildSenpaiList(items, query({ q: "存在しない語" }))).toEqual([]);
  });

  it("does not mutate the array it was given", () => {
    const original = items.map((i) => i.senpai.name);
    buildSenpaiList(items, query());
    expect(items.map((i) => i.senpai.name)).toEqual(original);
  });
});

describe("isClose", () => {
  it("counts either a shared trait or a connection", () => {
    expect(isClose(item("a", { traits: ["同じ経済学部"] }))).toBe(true);
    expect(isClose(item("b", { degree: DEGREE_MUTUAL }))).toBe(true);
    expect(isClose(item("c"))).toBe(false);
  });
});

describe("industriesOf", () => {
  it("lists each industry once, sorted, skipping blanks", () => {
    const pool = [
      item("a", { industry: "人材" }),
      item("b", { industry: "IT・SaaS" }),
      item("c", { industry: "人材" }),
      item("d", { industry: "" }),
    ];
    expect(industriesOf(pool)).toEqual(["IT・SaaS", "人材"]);
  });
});

describe("senpaiQuerySchema", () => {
  it("defaults to the closeness ordering with nothing filtered", () => {
    expect(senpaiQuerySchema.parse({})).toEqual({
      q: "",
      industry: "",
      companyId: "",
      closeOnly: false,
      sort: "closeness",
    });
  });

  it("reads a checkbox that arrived as a query string", () => {
    expect(senpaiQuerySchema.parse({ closeOnly: "true" }).closeOnly).toBe(true);
    expect(senpaiQuerySchema.parse({ closeOnly: "0" }).closeOnly).toBe(false);
  });

  it("rejects an unknown sort key", () => {
    expect(senpaiQuerySchema.safeParse({ sort: "wage" }).success).toBe(false);
  });
});
