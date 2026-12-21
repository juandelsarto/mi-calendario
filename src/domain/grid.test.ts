import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

import { daysInMonth } from "./dates";
import { buildMonthGrid, weekCount, type WeekStart } from "./grid";

const starts: WeekStart[] = ["monday", "sunday"];

describe("buildMonthGrid", () => {
  it("starts on the right column with a Monday week start", () => {
    // 1 Jan 2027 is a Friday: 4 leading days from December.
    const grid = buildMonthGrid({ year: 2027, month: 1, weekStart: "monday" });
    expect(grid[0]?.[4]).toMatchObject({
      year: 2027,
      month: 1,
      day: 1,
      inMonth: true,
    });
    expect(grid[0]?.[0]).toEqual({
      year: 2026,
      month: 12,
      day: 28,
      inMonth: false,
    });
  });

  it("starts on the right column with a Sunday week start", () => {
    const grid = buildMonthGrid({ year: 2027, month: 1, weekStart: "sunday" });
    expect(grid[0]?.[5]).toMatchObject({ day: 1, inMonth: true });
    expect(grid[0]?.[0]).toEqual({
      year: 2026,
      month: 12,
      day: 27,
      inMonth: false,
    });
  });

  it("uses 5 rows when the month fits", () => {
    expect(
      buildMonthGrid({ year: 2027, month: 4, weekStart: "monday" }),
    ).toHaveLength(5);
  });

  it("uses 6 rows when needed", () => {
    // May 2027 starts on a Saturday and has 31 days.
    expect(
      buildMonthGrid({ year: 2027, month: 5, weekStart: "monday" }),
    ).toHaveLength(6);
    expect(weekCount(2027, 5, "sunday")).toBe(6);
  });

  it("pads a month that would fit in 4 rows up to 5", () => {
    // Feb 2021 starts on Monday and has 28 days.
    const grid = buildMonthGrid({ year: 2021, month: 2, weekStart: "monday" });
    expect(grid).toHaveLength(5);
    expect(grid[4]?.every((cell) => !cell.inMonth)).toBe(true);
  });

  it("flags trailing cells from the next month, rolling over the year", () => {
    const grid = buildMonthGrid({ year: 2026, month: 12, weekStart: "monday" });
    const last = grid[grid.length - 1]?.[6];
    expect(last).toMatchObject({ year: 2027, month: 1, inMonth: false });
  });

  it("includes 29 February in leap years only", () => {
    const has29 = (year: number) =>
      buildMonthGrid({ year, month: 2, weekStart: "monday" })
        .flat()
        .some((cell) => cell.inMonth && cell.day === 29);
    expect(has29(2028)).toBe(true);
    expect(has29(2027)).toBe(false);
  });

  it("holds the structural invariants for any year, month and week start", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1900, max: 2200 }),
        fc.integer({ min: 1, max: 12 }),
        fc.constantFrom(...starts),
        (year, month, weekStart) => {
          const grid = buildMonthGrid({ year, month, weekStart });
          expect([5, 6]).toContain(grid.length);
          expect(grid.every((week) => week.length === 7)).toBe(true);
          const inMonth = grid.flat().filter((cell) => cell.inMonth);
          expect(inMonth.map((cell) => cell.day)).toEqual(
            Array.from({ length: daysInMonth(year, month) }, (_, i) => i + 1),
          );
        },
      ),
    );
  });
});
