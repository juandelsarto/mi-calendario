import { weekdayOf, type Month } from "./dates";

import type { WeekStart } from "./grid";
import type { RangePosition } from "./merge";

interface RangeLabelInput {
  year: number;
  month: Month;
  day: number;
  position: RangePosition;
  weekStart: WeekStart;
}

/**
 * Whether a day cell prints the name of a family date. A single-day date and the
 * first day of a range always do; the remaining days of a range only repeat the name
 * on the first day of each week row and on the first day of the month, and otherwise
 * show just the continuous bar.
 */
export function showsRangeLabel({
  year,
  month,
  day,
  position,
  weekStart,
}: RangeLabelInput): boolean {
  if (position === "single" || position === "start") return true;
  if (day === 1) return true;
  const firstWeekday = weekStart === "monday" ? 1 : 0;
  return weekdayOf(year, month, day) === firstWeekday;
}

/** Dates in a stable order (by id), so each range keeps the same lane across a week row. */
export function sortedByLane<T extends { id: string }>(
  dates: readonly T[],
): T[] {
  return [...dates].sort((a, b) => a.id.localeCompare(b.id));
}
