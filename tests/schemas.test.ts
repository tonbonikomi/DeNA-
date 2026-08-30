import { describe, expect, it } from "vitest";

import {
  companyInputSchema,
  consultationInputSchema,
  consultationPatchSchema,
} from "@/lib/schemas";

describe("consultationInputSchema", () => {
  it("requires a name", () => {
    expect(consultationInputSchema.safeParse({ studentName: "" }).success).toBe(false);
  });

  it("fills the optional fields with empty strings", () => {
    const parsed = consultationInputSchema.parse({ studentName: "まなみ" });
    expect(parsed).toMatchObject({
      studentName: "まなみ",
      circle: "",
      baito: "",
      freeTime: "",
      memo: "",
    });
  });

  it("trims surrounding whitespace", () => {
    const parsed = consultationInputSchema.parse({
      studentName: "  まなみ  ",
      circle: " テニサー ",
    });
    expect(parsed.studentName).toBe("まなみ");
    expect(parsed.circle).toBe("テニサー");
  });
});

describe("consultationPatchSchema", () => {
  it("accepts a status-only update", () => {
    expect(consultationPatchSchema.safeParse({ status: "SENT" }).success).toBe(true);
  });

  it("rejects an unknown status", () => {
    expect(consultationPatchSchema.safeParse({ status: "DONE" }).success).toBe(false);
  });

  it("rejects an empty patch", () => {
    expect(consultationPatchSchema.safeParse({}).success).toBe(false);
  });
});

describe("companyInputSchema", () => {
  const valid = {
    slug: "anchor",
    name: "Anchor.",
    area: "京都",
    work: "SNSマーケ",
    hours: "週8h〜",
    wage: "時給1,200円",
  };

  it("accepts a complete company", () => {
    const parsed = companyInputSchema.parse(valid);
    expect(parsed.active).toBe(true);
    expect(parsed.note).toBe("");
  });

  it.each(["Anchor", "an chor", "-anchor", "アンカー"])(
    "rejects the invalid slug %p",
    (slug) => {
      expect(companyInputSchema.safeParse({ ...valid, slug }).success).toBe(false);
    },
  );
});
