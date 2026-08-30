import { describe, expect, it } from "vitest";

import { nextSlots } from "@/lib/slots";

describe("nextSlots", () => {
  it("returns three future slots starting from tomorrow", () => {
    // 2026-08-29 は土曜日。翌日の日曜は飛ばす。
    const slots = nextSlots({ now: new Date(2026, 7, 29, 23, 30) });

    expect(slots).toEqual([
      "8/31(月) 12:15〜12:30",
      "9/1(火) 21:00〜21:15",
      "9/2(水) 12:15〜12:30",
    ]);
  });

  it("never proposes the current day, even just before midnight", () => {
    const slots = nextSlots({ now: new Date(2026, 7, 26, 23, 59, 59) });
    expect(slots[0]).toMatch(/^8\/27/);
  });

  it("crosses month and year boundaries", () => {
    const slots = nextSlots({ now: new Date(2026, 11, 30) });
    expect(slots).toEqual([
      "12/31(木) 12:15〜12:30",
      "1/1(金) 21:00〜21:15",
      "1/2(土) 12:15〜12:30",
    ]);
  });

  it("honours a custom skip list", () => {
    // 土日どちらも避ける。
    const slots = nextSlots({ now: new Date(2026, 7, 28), skipWeekdays: [0, 6] });
    expect(slots.every((slot) => !slot.includes("(土)") && !slot.includes("(日)"))).toBe(
      true,
    );
  });

  it("rejects a skip list that excludes every day", () => {
    expect(() => nextSlots({ skipWeekdays: [0, 1, 2, 3, 4, 5, 6] })).toThrow();
  });

  it("returns nothing when asked for no slots", () => {
    expect(nextSlots({ count: 0 })).toEqual([]);
  });
});
