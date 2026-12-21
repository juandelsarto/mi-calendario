import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

import {
  CELL_BACKGROUND,
  NON_TEXT_CONTRAST_MIN,
  PALETTES,
  TEXT_CONTRAST_MIN,
  TEXT_DARK,
  TEXT_LIGHT,
  contrastRatio,
  getTextColor,
  meetsNonTextContrast,
  parseHex,
  relativeLuminance,
} from "./contrast";

describe("parseHex", () => {
  it("parses long and short forms, with or without #", () => {
    expect(parseHex("#1f4e79")).toEqual({ r: 31, g: 78, b: 121 });
    expect(parseHex("FFF")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHex("#0a0")).toEqual({ r: 0, g: 170, b: 0 });
  });

  it("rejects invalid values", () => {
    for (const value of [
      "",
      "#12",
      "#12345",
      "#gggggg",
      "rgb(0,0,0)",
      "#1234567",
    ]) {
      expect(parseHex(value)).toBeNull();
    }
  });
});

describe("contrastRatio", () => {
  it("computes the WCAG reference values", () => {
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 10);
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBe(0);
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });

  it("is symmetric and 1 for equal colors", () => {
    expect(contrastRatio("#336699", "#ffffff")).toBeCloseTo(
      contrastRatio("#ffffff", "#336699"),
      10,
    );
    expect(contrastRatio("#336699", "#336699")).toBe(1);
  });

  it("throws on invalid input", () => {
    expect(() => contrastRatio("nope", "#fff")).toThrow();
  });
});

describe("getTextColor", () => {
  it("picks dark text on light backgrounds and light text on dark ones", () => {
    expect(getTextColor("#ffffff")).toBe(TEXT_DARK);
    expect(getTextColor("#dbe8f5")).toBe(TEXT_DARK);
    expect(getTextColor("#173b5c")).toBe(TEXT_LIGHT);
  });

  it("never returns the worse of the two tones when one reaches AA", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 0xffffff }), (n) => {
        const hex = `#${n.toString(16).padStart(6, "0")}`;
        const dark = contrastRatio(hex, TEXT_DARK);
        const light = contrastRatio(hex, TEXT_LIGHT);
        if (Math.max(dark, light) >= TEXT_CONTRAST_MIN) {
          const chosen = getTextColor(hex);
          expect(contrastRatio(hex, chosen)).toBeCloseTo(
            Math.max(dark, light),
            10,
          );
        }
      }),
    );
  });

  it("reaches 4.5:1 for any valid hex color (property)", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 0xffffff }), (n) => {
        const hex = `#${n.toString(16).padStart(6, "0")}`;
        expect(contrastRatio(hex, getTextColor(hex))).toBeGreaterThanOrEqual(
          TEXT_CONTRAST_MIN,
        );
      }),
      { numRuns: 2000 },
    );
  });

  it("documents why the black fallback exists: the two tokens alone dip below AA", () => {
    // Mid-tone background where ink-900 and white both fall short of 4.5:1.
    const hex = "#7a7a7a";
    expect(
      Math.max(contrastRatio(hex, TEXT_DARK), contrastRatio(hex, TEXT_LIGHT)),
    ).toBeLessThan(TEXT_CONTRAST_MIN);
    expect(getTextColor(hex)).toBe("#000000");
  });
});

describe("meetsNonTextContrast", () => {
  it("uses the 3:1 threshold", () => {
    expect(meetsNonTextContrast("#000000", "#ffffff")).toBe(true);
    expect(meetsNonTextContrast("#ffff00", "#ffffff")).toBe(false);
    expect(contrastRatio("#949494", "#ffffff")).toBeGreaterThanOrEqual(
      NON_TEXT_CONTRAST_MIN,
    );
  });
});

describe("PALETTES", () => {
  it("has unique english ids", () => {
    const ids = PALETTES.map((palette) => palette.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(5);
  });

  it.each(PALETTES.map((palette) => [palette.id, palette] as const))(
    "%s passes AA",
    (_id, palette) => {
      for (const key of ["primary", "secondary", "accent"] as const) {
        expect(parseHex(palette[key])).not.toBeNull();
        // Text drawn on each color is always legible.
        expect(
          contrastRatio(palette[key], getTextColor(palette[key])),
        ).toBeGreaterThanOrEqual(TEXT_CONTRAST_MIN);
      }
      // Primary carries text on the cell background.
      expect(
        contrastRatio(palette.primary, CELL_BACKGROUND),
      ).toBeGreaterThanOrEqual(TEXT_CONTRAST_MIN);
      // Indicators are non-text: 3:1 against the cell, and against the soft fill.
      expect(
        contrastRatio(palette.accent, CELL_BACKGROUND),
      ).toBeGreaterThanOrEqual(NON_TEXT_CONTRAST_MIN);
      expect(
        contrastRatio(palette.accent, palette.secondary),
      ).toBeGreaterThanOrEqual(NON_TEXT_CONTRAST_MIN);
      expect(
        contrastRatio(palette.primary, palette.secondary),
      ).toBeGreaterThanOrEqual(NON_TEXT_CONTRAST_MIN);
    },
  );
});
