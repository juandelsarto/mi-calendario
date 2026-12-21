import { describe, expect, it } from "vitest";

import { showsRangeLabel, sortedByLane } from "./range-label";

// December 2026 starts on a Tuesday: Mon 7, 14, 21, 28 and Sun 6, 13, 20, 27.
const base = { year: 2026, month: 12 } as const;

describe("showsRangeLabel", () => {
  it("always shows a single-day date", () => {
    expect(
      showsRangeLabel({
        ...base,
        day: 10,
        position: "single",
        weekStart: "monday",
      }),
    ).toBe(true);
  });

  it("shows the first day of a range", () => {
    expect(
      showsRangeLabel({
        ...base,
        day: 9,
        position: "start",
        weekStart: "sunday",
      }),
    ).toBe(true);
  });

  it("shows the first day of each week row when the week starts on Monday", () => {
    const show = (day: number) =>
      showsRangeLabel({
        ...base,
        day,
        position: "middle",
        weekStart: "monday",
      });
    expect(show(14)).toBe(true);
    expect(show(21)).toBe(true);
    expect(show(13)).toBe(false);
    expect(show(15)).toBe(false);
    expect(show(20)).toBe(false);
  });

  it("shows the first day of each week row when the week starts on Sunday", () => {
    const show = (day: number) =>
      showsRangeLabel({ ...base, day, position: "end", weekStart: "sunday" });
    expect(show(13)).toBe(true);
    expect(show(20)).toBe(true);
    expect(show(14)).toBe(false);
    expect(show(21)).toBe(false);
  });

  it("shows a range day at the month start, whatever the weekday", () => {
    expect(
      showsRangeLabel({
        ...base,
        day: 1,
        position: "middle",
        weekStart: "monday",
      }),
    ).toBe(true);
    expect(
      showsRangeLabel({
        ...base,
        day: 1,
        position: "end",
        weekStart: "sunday",
      }),
    ).toBe(true);
  });

  it("keeps the rest of a range as a bare bar", () => {
    expect(
      showsRangeLabel({
        ...base,
        day: 2,
        position: "middle",
        weekStart: "monday",
      }),
    ).toBe(false);
  });
});

describe("sortedByLane", () => {
  it("orders dates by id without mutating the input", () => {
    const input = [{ id: "b" }, { id: "a" }];
    expect(sortedByLane(input).map((d) => d.id)).toEqual(["a", "b"]);
    expect(input[0]?.id).toBe("b");
  });
});
