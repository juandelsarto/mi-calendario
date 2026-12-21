import type { DateType, FamilyDate } from "@/data/contract";

import { daysInMonth, type Month } from "./dates";
import { buildMonthGrid, type GridCell, type WeekStart } from "./grid";

import type { Holiday } from "./holidays";

/** Visibility switches. Anniversaries follow the birthdays switch. */
export interface ShowFlags {
  holidays: boolean;
  birthdays: boolean;
  special: boolean;
}

/** Where a day sits inside a (possibly multi-day) family date. */
export type RangePosition = "single" | "start" | "middle" | "end";

export interface DayDate {
  id: string;
  type: DateType;
  name: string;
  position: RangePosition;
}

export interface MonthCell extends GridCell {
  /** Always empty for cells outside the month. */
  holidays: Holiday[];
  /** Always empty for cells outside the month. */
  dates: DayDate[];
}

export type MonthView = MonthCell[][];

export interface MonthViewOptions {
  year: number;
  month: Month;
  weekStart: WeekStart;
  dates: readonly FamilyDate[];
  holidays: readonly Holiday[];
  show: ShowFlags;
}

export type YearViewOptions = Omit<MonthViewOptions, "month">;

export interface YearView {
  year: number;
  months: { month: Month; weeks: MonthView }[];
}

function isShown(type: DateType, show: ShowFlags): boolean {
  return type === "special" ? show.special : show.birthdays;
}

/** A Feb 29 date is shown on Feb 28 when the year has no Feb 29. */
function effectiveDay(year: number, month: Month, day: number): number {
  return Math.min(day, daysInMonth(year, month));
}

function positionOf(day: number, start: number, end: number): RangePosition {
  if (start === end) return "single";
  if (day === start) return "start";
  if (day === end) return "end";
  return "middle";
}

/** Days of the displayed month covered by a date, as an inclusive [start, end] pair. */
function coveredDays(
  date: FamilyDate,
  year: number,
  month: Month,
): [number, number] | null {
  if (date.month !== month) return null;
  const start = effectiveDay(year, month, date.day);
  let end = start;
  if (date.until) {
    // A range never leaves its starting month; clamp defensively.
    end =
      date.until.month === month
        ? effectiveDay(year, month, date.until.day)
        : daysInMonth(year, month);
    if (end < start) end = start;
  }
  return [start, end];
}

/** Builds one month: complete weeks, with holidays and family dates per in-month cell. */
export function buildMonthView({
  year,
  month,
  weekStart,
  dates,
  holidays,
  show,
}: MonthViewOptions): MonthView {
  const holidaysByDay = new Map<number, Holiday[]>();
  if (show.holidays) {
    for (const holiday of holidays) {
      if (holiday.month !== month) continue;
      const list = holidaysByDay.get(holiday.day) ?? [];
      list.push(holiday);
      holidaysByDay.set(holiday.day, list);
    }
  }

  const datesByDay = new Map<number, DayDate[]>();
  for (const date of dates) {
    if (!isShown(date.type, show)) continue;
    const range = coveredDays(date, year, month);
    if (!range) continue;
    const [start, end] = range;
    for (let day = start; day <= end; day += 1) {
      const list = datesByDay.get(day) ?? [];
      list.push({
        id: date.id,
        type: date.type,
        name: date.name,
        position: positionOf(day, start, end),
      });
      datesByDay.set(day, list);
    }
  }

  return buildMonthGrid({ year, month, weekStart }).map((week) =>
    week.map((cell) =>
      cell.inMonth
        ? {
            ...cell,
            holidays: holidaysByDay.get(cell.day) ?? [],
            dates: datesByDay.get(cell.day) ?? [],
          }
        : { ...cell, holidays: [], dates: [] },
    ),
  );
}

/** The 12 months of a year, January first. */
export function buildYearView(options: YearViewOptions): YearView {
  const months = Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    weeks: buildMonthView({ ...options, month: index + 1 }),
  }));
  return { year: options.year, months };
}
