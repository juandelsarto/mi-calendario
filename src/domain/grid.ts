import { addMonths, daysInMonth, weekdayOf, type Month } from "./dates";

export type WeekStart = "monday" | "sunday";

export interface GridCell {
  year: number;
  month: Month;
  day: number;
  /** False for the leading and trailing cells that belong to adjacent months. */
  inMonth: boolean;
}

export type MonthGrid = GridCell[][];

export interface MonthGridOptions {
  year: number;
  month: Month;
  weekStart: WeekStart;
}

/** Number of empty cells before day 1, given the week start. */
export function leadingDays(
  year: number,
  month: Month,
  weekStart: WeekStart,
): number {
  const weekday = weekdayOf(year, month, 1);
  return weekStart === "monday" ? (weekday + 6) % 7 : weekday;
}

/**
 * Number of week rows the month actually touches: 4 to 6. No row is ever made
 * only of days from the adjacent months.
 */
export function weekCount(
  year: number,
  month: Month,
  weekStart: WeekStart,
): number {
  return Math.ceil(
    (leadingDays(year, month, weekStart) + daysInMonth(year, month)) / 7,
  );
}

/**
 * Builds the month as complete weeks of 7 cells, one row per week that holds
 * at least one day of the month (4 to 6 rows). Adjacent-month cells that fill
 * the first and last weeks are flagged `inMonth: false`.
 */
export function buildMonthGrid({
  year,
  month,
  weekStart,
}: MonthGridOptions): MonthGrid {
  const lead = leadingDays(year, month, weekStart);
  const total = daysInMonth(year, month);
  const rows = weekCount(year, month, weekStart);
  const previous = addMonths(year, month, -1);
  const next = addMonths(year, month, 1);
  const previousTotal = daysInMonth(previous.year, previous.month);

  const grid: MonthGrid = [];
  for (let row = 0; row < rows; row++) {
    const week: GridCell[] = [];
    for (let col = 0; col < 7; col++) {
      const offset = row * 7 + col - lead + 1; // day number relative to the month
      if (offset < 1) {
        week.push({
          year: previous.year,
          month: previous.month,
          day: previousTotal + offset,
          inMonth: false,
        });
      } else if (offset > total) {
        week.push({
          year: next.year,
          month: next.month,
          day: offset - total,
          inMonth: false,
        });
      } else {
        week.push({ year, month, day: offset, inMonth: true });
      }
    }
    grid.push(week);
  }
  return grid;
}
