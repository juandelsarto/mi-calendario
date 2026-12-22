import { describe, expect, it } from "vitest";

import { PALETTES } from "@/domain/contrast";

import {
  colorStyleVars,
  isCustomPalette,
  resolveColors,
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
