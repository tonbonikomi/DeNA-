import { describe, expect, it } from "vitest";

import { isDatabaseNotReady } from "@/lib/db";

describe("isDatabaseNotReady", () => {
  it.each(["P1003", "P2021", "P2022"])(
    "recognizes Prisma code %s as a missing setup step",
    (code) => {
      expect(isDatabaseNotReady({ code })).toBe(true);
    },
  );

  it("does not swallow unrelated Prisma errors", () => {
    // P2002 は一意制約違反。セットアップ漏れではないので握りつぶさない。
    expect(isDatabaseNotReady({ code: "P2002" })).toBe(false);
  });

  it.each([null, undefined, "boom", new Error("boom"), {}])(
    "returns false for %p",
    (value) => {
      expect(isDatabaseNotReady(value)).toBe(false);
    },
  );
});
