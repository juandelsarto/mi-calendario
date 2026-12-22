import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

import { PALETTES, contrastRatio } from "./contrast";
import {
  ANNIVERSARY_FILL,
  ANNIVERSARY_INK,
  HOLIDAY_FILLS,
  TINT_OPACITY,
  blendOver,
  cellLook,
  isSplitLayout,
  monthColorVars,
} from "./month-style";

import type { Holiday, HolidayType } from "./holidays";
import type { DayDate, MonthCell } from "./merge";

const cell = (overrides: Partial<MonthCell> = {}): MonthCell => ({
  year: 2027,
  month: 3,
  day: 10,
  inMonth: true,
  holidays: [],
  dates: [],
  ...overrides,
});

const holiday = (type: HolidayType): Holiday => ({
  month: 3,
  day: 10,
  type,
  name: type,
});

const dayDate = (overrides: Partial<DayDate>): DayDate => ({
  id: "d",
  type: "birthday",
  name: "Cumple",
  position: "single",
  ...overrides,
});

const toHex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

describe("cellLook", () => {
  it("flags adjacent-month days as outside", () => {
    expect(cellLook(cell({ inMonth: false })).kind).toBe("outside");
  });

  it("gives holidays their fixed fill, the strongest kind winning", () => {
    const look = cellLook(
      cell({ holidays: [holiday("bridge"), holiday("fixed")] }),
    );
    expect(look).toMatchObject({
      kind: "holiday",
      holidayType: "fixed",
      fill: HOLIDAY_FILLS.fixed,
    });
  });

  it("ranks holiday over anniversary over birthday over special", () => {
    const anniversary = dayDate({ id: "a", type: "anniversary" });
    const birthday = dayDate({ id: "b", type: "birthday" });
    const special = dayDate({ id: "s", type: "special" });
    expect(
      cellLook(cell({ holidays: [holiday("other")], dates: [anniversary] }))
        .kind,
    ).toBe("holiday");
    expect(cellLook(cell({ dates: [birthday, anniversary] })).kind).toBe(
      "anniversary",
    );
    expect(cellLook(cell({ dates: [special, birthday] })).kind).toBe(
      "birthday",
    );
    expect(cellLook(cell({ dates: [special] })).kind).toBe("special");
    expect(cellLook(cell()).kind).toBe("plain");
  });

  it("does not color a cell for a multi-day date", () => {
    const range = dayDate({ type: "special", position: "middle" });
    expect(cellLook(cell({ dates: [range] })).kind).toBe("plain");
  });

  it("uses the side-by-side layout only for featured kinds", () => {
    expect(isSplitLayout("holiday")).toBe(true);
    expect(isSplitLayout("birthday")).toBe(true);
    expect(isSplitLayout("special")).toBe(false);
    expect(isSplitLayout("plain")).toBe(false);
  });
});

describe("fixed fills keep AA text", () => {
  it.each(Object.entries(HOLIDAY_FILLS))(
    "holiday %s reaches 4.5:1 with its ink",
    (type, fill) => {
      const look = cellLook(cell({ holidays: [holiday(type as HolidayType)] }));
      expect(look.ink).toBeDefined();
      expect(contrastRatio(fill, look.ink as string)).toBeGreaterThanOrEqual(
        4.5,
      );
    },
  );

  it("anniversary white text reaches 4.5:1 on the red fill", () => {
    expect(
      contrastRatio(ANNIVERSARY_FILL, ANNIVERSARY_INK),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("anniversary text stays AA over the hearts of the pattern (50% opacity)", () => {
    for (const heart of ["#e5484d", "#d6409f"]) {
      const under = blendOver(heart, ANNIVERSARY_FILL, 0.5);
      expect(contrastRatio(under, ANNIVERSARY_INK)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("blendOver", () => {
  it("returns the endpoints at alpha 0 and 1", () => {
    expect(blendOver("#123456", "#ffffff", 1)).toBe("#123456");
    expect(blendOver("#123456", "#ffffff", 0)).toBe("#ffffff");
  });
});

describe("monthColorVars", () => {
  it("keeps every curated palette's primary as the text color", () => {
    for (const palette of PALETTES) {
      const vars = monthColorVars(palette);
      expect(vars["--month-ink"]).toBe(palette.primary);
      expect(vars["--month-heading"]).toBe(palette.primary);
    }
  });

  it("always reaches 4.5:1 on the tinted day and on white, for any colors", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 0xffffff }),
        fc.integer({ min: 0, max: 0xffffff }),
        (p, s) => {
          const primary = toHex(p);
          const secondary = toHex(s);
          const vars = monthColorVars({ primary, secondary });
          const tint = blendOver(secondary, "#ffffff", TINT_OPACITY);
          expect(
            contrastRatio(vars["--month-ink"] as string, tint),
          ).toBeGreaterThanOrEqual(4.5);
          expect(
            contrastRatio(vars["--month-heading"] as string, "#ffffff"),
          ).toBeGreaterThanOrEqual(4.5);
        },
      ),
    );
  });
});
