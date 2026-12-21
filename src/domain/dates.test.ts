import { describe, expect, it } from "vitest";

import { addMonths, daysInMonth, isLeapYear, weekdayOf } from "./dates";

describe("isLeapYear", () => {
  it.each([
    [2024, true],
    [2023, false],
    [1900, false],
    [2000, true],
    [2100, false],
  ])("%i -> %s", (year, expected) => {
    expect(isLeapYear(year)).toBe(expected);
  });
});

describe("daysInMonth", () => {
  it("returns the length of every month in a common year", () => {
    const lengths = Array.from({ length: 12 }, (_, i) =>
      daysInMonth(2027, i + 1),
    );
    expect(lengths).toEqual([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
  });

  it("gives February 29 days in leap years", () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2100, 2)).toBe(28);
  });

  it("rejects months outside 1-12", () => {
    expect(() => daysInMonth(2027, 0)).toThrow(RangeError);
    expect(() => daysInMonth(2027, 13)).toThrow(RangeError);
  });
});

describe("weekdayOf", () => {
  it("matches known dates (0 = Sunday)", () => {
    expect(weekdayOf(2027, 1, 1)).toBe(5); // Friday
    expect(weekdayOf(2024, 2, 29)).toBe(4); // Thursday
    expect(weekdayOf(2000, 1, 1)).toBe(6); // Saturday
  });

  it("handles years below 100 without the legacy two-digit mapping", () => {
    expect(weekdayOf(50, 1, 1)).toBe(weekdayOf(50 + 400, 1, 1));
  });
});

describe("addMonths", () => {
  it("wraps across year boundaries in both directions", () => {
    expect(addMonths(2027, 12, 1)).toEqual({ year: 2028, month: 1 });
    expect(addMonths(2027, 1, -1)).toEqual({ year: 2026, month: 12 });
    expect(addMonths(2027, 5, 0)).toEqual({ year: 2027, month: 5 });
    expect(addMonths(2027, 1, -13)).toEqual({ year: 2025, month: 12 });
  });
});
