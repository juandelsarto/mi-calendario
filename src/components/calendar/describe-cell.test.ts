import { describe, expect, it } from "vitest";

import type { MonthCell } from "@/domain/merge";

import { describeCell } from "./describe-cell";

const base: MonthCell = {
  year: 2027,
  month: 7,
  day: 9,
  inMonth: true,
  holidays: [],
  dates: [],
};

describe("describeCell", () => {
  it("reads only the day when the cell is empty", () => {
    expect(describeCell(base)).toBe("9 de julio");
  });

  it("includes the holiday type, name and range position", () => {
    const text = describeCell({
      ...base,
      holidays: [
        { month: 7, day: 9, type: "fixed", name: "Día de la Independencia" },
      ],
      dates: [
        { id: "a", type: "special", name: "Viaje", position: "start" },
        {
          id: "b",
          type: "birthday",
          name: "Cumple de Ana",
          position: "single",
        },
      ],
    });
    expect(text).toBe(
      "9 de julio, feriado inamovible: Día de la Independencia; fecha especial: Viaje (empieza); cumpleaños: Cumple de Ana",
    );
  });
});
