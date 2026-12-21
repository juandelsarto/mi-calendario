import { describe, expect, it } from "vitest";

import { pickVisibleMonth } from "./visible-month";

describe("pickVisibleMonth", () => {
  it("returns the month with the most visible pixels", () => {
    const heights = new Map([
      [3, 120],
      [4, 480],
    ]);
    expect(pickVisibleMonth(heights, 1)).toBe(4);
  });

  it("breaks ties in favour of the earlier month", () => {
    const heights = new Map([
      [5, 300],
      [4, 300],
    ]);
    expect(pickVisibleMonth(heights, 1)).toBe(4);
  });

  it("keeps the fallback when nothing is visible", () => {
    expect(pickVisibleMonth(new Map(), 7)).toBe(7);
    expect(pickVisibleMonth(new Map([[2, 0]]), 7)).toBe(7);
  });
});
