import { describe, expect, it } from "vitest";

import {
  applicationDecisionSchema,
  applicationInputSchema,
  juniorInputSchema,
  juniorPatchSchema,
  senpaiInputSchema,
  tokenSchema,
} from "@/lib/schemas";

describe("juniorInputSchema", () => {
  it("fills optional fields so the DB never sees undefined", () => {
    const parsed = juniorInputSchema.parse({ name: "まなみ" });
    expect(parsed.circle).toBe("");
    expect(parsed.wantToKnow).toBe("");
    expect(parsed.friends).toBe("");
  });

  it("requires only a name, so registering is one field of work", () => {
    expect(juniorInputSchema.safeParse({ name: "まなみ" }).success).toBe(true);
    expect(juniorInputSchema.safeParse({ name: " " }).success).toBe(false);
  });

  it("does not split surrogate pairs when measuring length", () => {
    const parsed = juniorInputSchema.parse({ name: "😀".repeat(20) });
    expect(parsed.name).toBe("😀".repeat(20));
  });
});

describe("juniorPatchSchema", () => {
  it("rejects an empty body", () => {
    expect(juniorPatchSchema.safeParse({}).success).toBe(false);
  });

  it("accepts a single-field update", () => {
    expect(juniorPatchSchema.safeParse({ wantToKnow: "両立できる?" }).success).toBe(
      true,
    );
  });
});

describe("senpaiInputSchema", () => {
  const base = {
    name: "三上",
    companyId: "c1",
    role: "SNSマーケ",
    canTell: "両立の仕方",
  };

  it("defaults capacity and accepting so a new senpai is reachable", () => {
    const parsed = senpaiInputSchema.parse(base);
    expect(parsed.accepting).toBe(true);
    expect(parsed.capacity).toBe(2);
  });

  it("requires something the senpai can actually talk about", () => {
    // ギブが空だと、後輩には申し込む理由が見えない。
    expect(senpaiInputSchema.safeParse({ ...base, canTell: "" }).success).toBe(false);
  });

  it("requires an internship to point at", () => {
    expect(senpaiInputSchema.safeParse({ ...base, companyId: "" }).success).toBe(false);
  });

  it("reads capacity sent as a string from a form", () => {
    expect(senpaiInputSchema.parse({ ...base, capacity: "3" }).capacity).toBe(3);
  });

  it("rejects a negative capacity", () => {
    expect(senpaiInputSchema.safeParse({ ...base, capacity: -1 }).success).toBe(false);
  });
});

describe("applicationInputSchema", () => {
  it("requires a question", () => {
    expect(
      applicationInputSchema.safeParse({ senpaiId: "s1", wantToKnow: " " }).success,
    ).toBe(false);
  });

  it("makes the give-back optional", () => {
    const parsed = applicationInputSchema.parse({
      senpaiId: "s1",
      wantToKnow: "両立できる?",
    });
    expect(parsed.giveBack).toBe("");
  });
});

describe("applicationDecisionSchema", () => {
  it("requires a slot when accepting", () => {
    // 承認したのに日程が空だと、結局DMで日程調整が始まってしまう。
    expect(applicationDecisionSchema.safeParse({ status: "ACCEPTED" }).success).toBe(
      false,
    );
  });

  it("does not require a slot when declining", () => {
    expect(applicationDecisionSchema.safeParse({ status: "DECLINED" }).success).toBe(
      true,
    );
  });

  it("rejects a status the senpai is not allowed to set", () => {
    expect(applicationDecisionSchema.safeParse({ status: "PENDING" }).success).toBe(
      false,
    );
  });
});

describe("tokenSchema", () => {
  it("accepts a generated token", () => {
    expect(tokenSchema.safeParse("a".repeat(32)).success).toBe(true);
  });

  it.each(["short", "UPPERCASE0000000", "../../etc/passwd", ""])(
    "rejects %p",
    (value) => {
      expect(tokenSchema.safeParse(value).success).toBe(false);
    },
  );
});
