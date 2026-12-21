import { PALETTES, getTextColor, type Palette } from "@/domain/contrast";

import type { OwnerPrefs } from "./preferences";

export const COLOR_KEYS = ["primary", "secondary", "accent"] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];
export type CalendarColors = Record<ColorKey, string>;

function paletteOf(prefs: Pick<OwnerPrefs, "palette">): Palette {
  return PALETTES.find((p) => p.id === prefs.palette) ?? PALETTES[0]!;
}

/** Custom colors are active as soon as any entry exists in `colors`. */
export function isCustomPalette(prefs: Pick<OwnerPrefs, "colors">): boolean {
  return COLOR_KEYS.some((key) => prefs.colors[key] !== undefined);
}

/** Palette colors with the user's custom overrides applied on top. */
export function resolveColors(
  prefs: Pick<OwnerPrefs, "palette" | "colors">,
): CalendarColors {
  const palette = paletteOf(prefs);
  return {
    primary: prefs.colors.primary ?? palette.primary,
    secondary: prefs.colors.secondary ?? palette.secondary,
    accent: prefs.colors.accent ?? palette.accent,
  };
}

/** Custom properties for the calendar root (`--calendar-*`). */
export function colorStyleVars(colors: CalendarColors): Record<string, string> {
  return {
    "--calendar-primary": colors.primary,
    "--calendar-secondary": colors.secondary,
    "--calendar-accent": colors.accent,
    "--calendar-primary-foreground": getTextColor(colors.primary),
    "--calendar-secondary-foreground": getTextColor(colors.secondary),
    "--calendar-accent-foreground": getTextColor(colors.accent),
  };
}
