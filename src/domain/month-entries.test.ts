import { describe, expect, it } from "vitest";

import { buildMonthView } from "./merge";
import { monthEntries } from "./month-entries";

const show = { holidays: true, birthdays: true, special: true };

describe("monthEntries", () => {
  it("lists holidays and collapses ranges into one entry", () => {
    const view = buildMonthView({
      year: 2027,
      month: 7,
      weekStart: "monday",
      show,
      holidays: [{ month: 7, day: 9, type: "fixed", name: "Independencia" }],
      dates: [
        {
          id: "trip",
          type: "special",
          name: "Viaje",
          month: 7,
          day: 5,
          until: { month: 7, day: 8 },
          ownerIds: ["x"],
        },
        {
          id: "bday",
          type: "birthday",
          name: "Cumple",
          month: 7,
          day: 9,
          ownerIds: ["x"],
        },
      ],
    });
    const entries = monthEntries(view);
    expect(entries).toHaveLength(3);
    expect(entries[0]).toMatchObject({ name: "Viaje", startDay: 5, endDay: 8 });
    expect(entries.map((entry) => entry.kind)).toEqual([
      "date",
      "date",
      "holiday",
    ]);
  });

  it("is empty for a month without entries", () => {
    const view = buildMonthView({
      year: 2027,
      month: 3,
      weekStart: "monday",
      show,
      holidays: [],
      dates: [],
    });
    expect(monthEntries(view)).toEqual([]);
  });
});
