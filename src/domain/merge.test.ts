import { describe, expect, it } from "vitest";

import type { FamilyDate } from "@/data/contract";
import snapshotJson from "@/data/holidays/snapshot.json";
import { DATES } from "@/data/local/seed";

import { snapshotSchema } from "./holidays";
import { buildMonthView, buildYearView, type ShowFlags } from "./merge";

import type { Holiday } from "./holidays";

const allOn: ShowFlags = { holidays: true, birthdays: true, special: true };

const holiday = (month: number, day: number, name = "Holiday"): Holiday => ({
  month,
  day,
  type: "fixed",
  name,
});

const date = (overrides: Partial<FamilyDate> & { id: string }): FamilyDate => ({
  type: "birthday",
  name: overrides.id,
  month: 3,
  day: 10,
  ownerIds: ["family"],
  ...overrides,
});

function cellAt(
  weeks: ReturnType<typeof buildMonthView>,
  day: number,
  inMonth = true,
) {
  const found = weeks
    .flat()
    .find((c) => c.day === day && c.inMonth === inMonth);
  if (!found) throw new Error(`no cell ${day}`);
  return found;
}

const base = { year: 2027, month: 3, weekStart: "monday" as const };

describe("buildMonthView", () => {
  it("places holidays and dates on their day", () => {
    const view = buildMonthView({
      ...base,
      dates: [date({ id: "b1", day: 10 })],
      holidays: [holiday(3, 24)],
      show: allOn,
    });
    expect(cellAt(view, 10).dates.map((d) => d.id)).toEqual(["b1"]);
    expect(cellAt(view, 24).holidays).toHaveLength(1);
    expect(cellAt(view, 11).dates).toEqual([]);
  });

  it("respects the visibility switches", () => {
    const dates = [
      date({ id: "b", type: "birthday", day: 5 }),
      date({ id: "a", type: "anniversary", day: 6 }),
      date({ id: "s", type: "special", day: 7 }),
    ];
    const holidays = [holiday(3, 8)];
    const only = (show: ShowFlags) =>
      buildMonthView({ ...base, dates, holidays, show })
        .flat()
        .flatMap((c) => [
          ...c.dates.map((d) => d.id),
          ...c.holidays.map(() => "h"),
        ]);

    expect(only(allOn)).toEqual(["b", "a", "s", "h"]);
    expect(only({ holidays: false, birthdays: true, special: true })).toEqual([
      "b",
      "a",
      "s",
    ]);
    expect(only({ holidays: true, birthdays: false, special: true })).toEqual([
      "s",
      "h",
    ]);
    expect(only({ holidays: true, birthdays: true, special: false })).toEqual([
      "b",
      "a",
      "h",
    ]);
    expect(only({ holidays: false, birthdays: false, special: false })).toEqual(
      [],
    );
  });

  it("expands a range day by day with start, middle and end marks", () => {
    const view = buildMonthView({
      ...base,
      dates: [
        date({
          id: "trip",
          type: "special",
          day: 10,
          until: { month: 3, day: 12 },
        }),
      ],
      holidays: [],
      show: allOn,
    });
    const positions = [9, 10, 11, 12, 13].map(
      (day) => cellAt(view, day).dates[0]?.position,
    );
    expect(positions).toEqual([undefined, "start", "middle", "end", undefined]);
  });

  it("marks a one-day entry as single", () => {
    const view = buildMonthView({
      ...base,
      dates: [date({ id: "b", day: 10 })],
      holidays: [],
      show: allOn,
    });
    expect(cellAt(view, 10).dates[0]?.position).toBe("single");
  });

  it("keeps a range that crosses a holiday and lists both", () => {
    const view = buildMonthView({
      ...base,
      dates: [
        date({
          id: "trip",
          type: "special",
          day: 22,
          until: { month: 3, day: 26 },
        }),
      ],
      holidays: [holiday(3, 24, "Memoria")],
      show: allOn,
    });
    const cell = cellAt(view, 24);
    expect(cell.holidays.map((h) => h.name)).toEqual(["Memoria"]);
    expect(cell.dates[0]?.position).toBe("middle");
  });

  it("lists two events on the same day", () => {
    const view = buildMonthView({
      ...base,
      dates: [date({ id: "b1", day: 15 }), date({ id: "b2", day: 15 })],
      holidays: [],
      show: allOn,
    });
    expect(cellAt(view, 15).dates.map((d) => d.id)).toEqual(["b1", "b2"]);
  });

  it("shows a birthday that falls on a holiday", () => {
    const view = buildMonthView({
      ...base,
      dates: [date({ id: "b", day: 24 })],
      holidays: [holiday(3, 24)],
      show: allOn,
    });
    const cell = cellAt(view, 24);
    expect(cell.holidays).toHaveLength(1);
    expect(cell.dates).toHaveLength(1);
  });

  it("shows Feb 29 on Feb 28 in non-leap years and on Feb 29 in leap years", () => {
    const leapDay = [date({ id: "leap", month: 2, day: 29 })];
    for (const year of [2026, 2027]) {
      const view = buildMonthView({
        year,
        month: 2,
        weekStart: "monday",
        dates: leapDay,
        holidays: [],
        show: allOn,
      });
      expect(cellAt(view, 28).dates.map((d) => d.id)).toEqual(["leap"]);
      expect(view.flat().filter((c) => c.dates.length > 0)).toHaveLength(1);
    }
    const leap = buildMonthView({
      year: 2028,
      month: 2,
      weekStart: "monday",
      dates: leapDay,
      holidays: [],
      show: allOn,
    });
    expect(cellAt(leap, 29).dates.map((d) => d.id)).toEqual(["leap"]);
    expect(cellAt(leap, 28).dates).toEqual([]);
  });

  it("leaves cells outside the month empty", () => {
    const view = buildMonthView({
      ...base,
      dates: [
        date({ id: "b", month: 3, day: 1 }),
        date({ id: "c", month: 2, day: 28 }),
      ],
      holidays: [holiday(2, 28), holiday(4, 1)],
      show: allOn,
    });
    for (const cell of view.flat().filter((c) => !c.inMonth)) {
      expect(cell.dates).toEqual([]);
      expect(cell.holidays).toEqual([]);
    }
  });
});

describe("buildYearView", () => {
  it("returns 12 months in order", () => {
    const view = buildYearView({
      year: 2027,
      weekStart: "sunday",
      dates: [],
      holidays: [],
      show: allOn,
    });
    expect(view.months.map((m) => m.month)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
    expect(view.year).toBe(2027);
  });
});

describe("integration with real seed and holiday snapshot", () => {
  const snapshot = snapshotSchema.parse(snapshotJson);
  const holidays = snapshot.years["2027"] ?? [];
  const familyDates = DATES.filter((d) => d.ownerIds.includes("family"));
  const year = buildYearView({
    year: 2027,
    weekStart: "monday",
    dates: familyDates,
    holidays,
    show: allOn,
  });
  const month = (n: number) => year.months[n - 1]!.weeks;

  it("has at least 5 events in June for the family profile", () => {
    const total = month(6)
      .flat()
      .reduce((sum, c) => sum + c.dates.length + c.holidays.length, 0);
    expect(total).toBeGreaterThanOrEqual(5);
  });

  it("shows a holiday and winter vacation together on July 9", () => {
    const cell = cellAt(month(7), 9);
    expect(cell.holidays.length).toBeGreaterThan(0);
    expect(cell.dates.some((d) => d.name.includes("invierno"))).toBe(true);
  });
});
