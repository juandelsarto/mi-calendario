import { describe, expect, it } from "vitest";

import {
  dayAndMonth,
  formatDataDate,
  monthName,
  weekdayNames,
} from "./calendar-intl";

describe("calendar-intl", () => {
  it("names months in both languages", () => {
    expect(monthName("es", 2027, 7)).toBe("Julio");
    expect(monthName("en", 2027, 7)).toBe("July");
  });

  it("orders weekdays by week start", () => {
    expect(weekdayNames("es", "monday")[0]?.long).toBe("Lunes");
    expect(weekdayNames("es", "monday")[6]?.long).toBe("Domingo");
    expect(weekdayNames("en", "sunday")[0]?.long).toBe("Sunday");
    expect(weekdayNames("en", "sunday")).toHaveLength(7);
  });

  it("formats a day and month", () => {
    expect(dayAndMonth("es", 2027, 7, 9)).toBe("9 de julio");
    expect(dayAndMonth("en", 2027, 7, 9)).toBe("July 9");
  });

  it("formats data dates as dd/mm/yyyy in Argentina time", () => {
    expect(formatDataDate("2026-12-21T01:00:00.000Z")).toBe("20/12/2026");
  });
});
