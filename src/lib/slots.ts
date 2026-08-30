const WEEKDAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"] as const;

/**
 * 学生が15分だけ話せる時間帯。昼休みと夜を交互に出して、
 * 「どっちか都合よければ」と聞ける形にしている。
 */
const TIME_SLOTS = ["12:15〜12:30", "21:00〜21:15"] as const;

export const DEFAULT_SLOT_COUNT = 3;

export interface SlotOptions {
  /** 基準日。テスト用に注入できるようにしている。 */
  now?: Date;
  count?: number;
  /** 除外する曜日(0=日)。既定では日曜を避ける。 */
  skipWeekdays?: readonly number[];
}

/**
 * 翌日以降の面談候補枠を生成する。
 *
 * 純粋関数として `now` を受け取るのは、深夜0時をまたぐと結果が変わるコードを
 * テストで固定するため。
 */
export function nextSlots(options: SlotOptions = {}): string[] {
  const {
    now = new Date(),
    count = DEFAULT_SLOT_COUNT,
    skipWeekdays = [0],
  } = options;

  if (count <= 0) return [];

  const skip = new Set(skipWeekdays);
  if (skip.size >= 7) {
    throw new Error("skipWeekdays cannot exclude every day of the week");
  }

  const cursor = new Date(now.getTime());
  cursor.setHours(0, 0, 0, 0);

  const slots: string[] = [];
  while (slots.length < count) {
    cursor.setDate(cursor.getDate() + 1);
    const weekday = cursor.getDay();
    if (skip.has(weekday)) continue;

    const time = TIME_SLOTS[slots.length % TIME_SLOTS.length];
    slots.push(
      `${cursor.getMonth() + 1}/${cursor.getDate()}(${WEEKDAY_LABELS[weekday]}) ${time}`,
    );
  }

  return slots;
}
