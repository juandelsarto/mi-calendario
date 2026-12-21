/**
 * Calendar date arithmetic on plain integers.
 * Months are 1-12 and weekdays are 0 (Sunday) to 6 (Saturday).
 * Never parses date strings and never depends on the local time zone:
 * everything goes through Date.UTC.
 */

export type Month = number;
export type Weekday = number;

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: Month): number {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Invalid month: ${month}`);
  }
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** Weekday of a calendar date: 0 = Sunday ... 6 = Saturday. */
export function weekdayOf(year: number, month: Month, day: number): Weekday {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCDay();
}

/** Month and year `delta` months away from the given one (delta may be negative). */
export function addMonths(
  year: number,
  month: Month,
  delta: number,
): { year: number; month: Month } {
  const index = year * 12 + (month - 1) + delta;
  return {
    year: Math.floor(index / 12),
    month: (((index % 12) + 12) % 12) + 1,
  };
}
