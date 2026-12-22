import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

import {
  NON_TEXT_CONTRAST_MIN,
  PALETTES,
  TEXT_CONTRAST_MIN,
  contrastRatio,
} from "@/domain/contrast";
import { hexToOklch } from "@/domain/oklch";

import {
  colorStyleVars,
  isCustomPalette,
  resolveColors,
  surroundStyleVars,
} from "./calendar-colors";

describe("calendar colors", () => {
  it("uses the palette when there are no custom colors", () => {
    const colors = resolveColors({ palette: "forest", colors: {} });
    expect(colors.primary).toBe(
      PALETTES.find((p) => p.id === "forest")?.primary,
    );
    expect(isCustomPalette({ colors: {} })).toBe(false);
  });

  it("lets custom colors win over the palette", () => {
    const prefs = { palette: "ocean", colors: { accent: "#112233" } } as const;
    expect(resolveColors(prefs).accent).toBe("#112233");
    expect(isCustomPalette(prefs)).toBe(true);
  });

  it("derives readable foreground colors", () => {
    const vars = colorStyleVars({
      primary: "#000000",
      secondary: "#ffffff",
      accent: "#c2410c",
    });
    expect(vars["--calendar-primary-foreground"]).toBe("#ffffff");
    expect(vars["--calendar-secondary-foreground"]).toBe("#14202b");
  });

  it("adds month text colors that stay AA even for a too-light primary", () => {
    const vars = colorStyleVars({
      primary: "#9ab0c8",
      secondary: "#dbe8f5",
      accent: "#c2410c",
    });
    expect(vars["--month-ink"]).toBe("#14202b");
    expect(vars["--month-heading"]).toBe("#14202b");
    const curated = colorStyleVars(PALETTES[0]!);
    expect(curated["--month-ink"]).toBe(PALETTES[0]!.primary);
  });
});

const hexColor = fc
  .tuple(
    fc.integer({ min: 0, max: 255 }),
    fc.integer({ min: 0, max: 255 }),
    fc.integer({ min: 0, max: 255 }),
  )
  .map(
    (channels) =>
      `#${channels.map((value) => value.toString(16).padStart(2, "0")).join("")}`,
  );

/** White paper against the surround page: a strong lightness contrast. */
const PAPER_CONTRAST_MIN = 10;

describe("surround colors", () => {
  it("keep every pairing readable for any palette", () => {
    fc.assert(
      fc.property(hexColor, hexColor, (primary, accent) => {
        const vars = surroundStyleVars({ primary, accent });
        const bg = vars["--surround"]!;
        const raised = vars["--surround-raised"]!;
        for (const surface of [bg, raised]) {
          expect(
            contrastRatio(vars["--surround-foreground"]!, surface),
          ).toBeGreaterThanOrEqual(TEXT_CONTRAST_MIN);
          expect(
            contrastRatio(vars["--surround-muted"]!, surface),
          ).toBeGreaterThanOrEqual(TEXT_CONTRAST_MIN);
          expect(
            contrastRatio(vars["--surround-mark"]!, surface),
          ).toBeGreaterThanOrEqual(NON_TEXT_CONTRAST_MIN);
          // The primary action (and the current-month ring) stands out from the surround.
          expect(
            contrastRatio(vars["--surround-primary"]!, surface),
          ).toBeGreaterThanOrEqual(NON_TEXT_CONTRAST_MIN);
        }
        expect(contrastRatio("#ffffff", bg)).toBeGreaterThanOrEqual(
          PAPER_CONTRAST_MIN,
        );
        expect(
          contrastRatio(
            vars["--surround-primary"]!,
            vars["--surround-primary-foreground"]!,
          ),
        ).toBeGreaterThanOrEqual(TEXT_CONTRAST_MIN);
      }),
    );
  });

  it("stays dark even for a very light custom primary", () => {
    for (const primary of ["#ffffff", "#f0e68c", "#ffff00"]) {
      const bg = surroundStyleVars({ primary, accent: "#c2410c" })[
        "--surround"
      ]!;
      expect(hexToOklch(bg).l).toBeLessThanOrEqual(0.3);
    }
  });

  it("follows the hue of the palette primary", () => {
    for (const palette of PALETTES) {
      const bg = hexToOklch(surroundStyleVars(palette)["--surround"]!);
      const primary = hexToOklch(palette.primary);
      const delta = Math.abs(((bg.h - primary.h + 540) % 360) - 180);
      expect(delta).toBeLessThan(8);
    }
  });

  it("matches the Ocean defaults in index.css", () => {
    expect(surroundStyleVars(PALETTES[0]!)).toMatchObject({
      "--surround": "#0d2338",
      "--surround-primary": "#ff9d7e",
    });
  });
});
