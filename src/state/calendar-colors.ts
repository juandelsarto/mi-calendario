import {
  PALETTES,
  getTextColor,
  meetsTextContrast,
  type Palette,
} from "@/domain/contrast";
import { monthColorVars } from "@/domain/month-style";
import { hexToOklch, oklchToHex } from "@/domain/oklch";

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

/**
 * Custom properties for the calendar root: the `--calendar-*` colors and the
 * AA-safe text colors of the month grid (`--month-ink`, `--month-heading`).
 */
export function colorStyleVars(colors: CalendarColors): Record<string, string> {
  return {
    "--calendar-primary": colors.primary,
    "--calendar-secondary": colors.secondary,
    "--calendar-accent": colors.accent,
    "--calendar-primary-foreground": getTextColor(colors.primary),
    "--calendar-secondary-foreground": getTextColor(colors.secondary),
    "--calendar-accent-foreground": getTextColor(colors.accent),
    ...monthColorVars(colors),
  };
}

/*
 * The "surround": everything around the white paper preview (page, header,
 * month rail, legend). A deep tone of the palette's primary hue, so the paper
 * stands out by lightness and the chrome follows the chosen palette. Lightness
 * is fixed rather than taken from the color, so any custom color (even a very
 * light one) still yields a dark surround; chroma is capped so a saturated
 * color reads as a deep tint, not a neon page.
 */
const SURROUND_TONES = {
  /** Page behind the paper. */
  bg: { l: 0.25, chroma: 0.55, maxChroma: 0.055 },
  /** Header, legend and the current month card. */
  raised: { l: 0.295, chroma: 0.55, maxChroma: 0.055 },
  /** Hairlines between surround regions (decorative, no contrast minimum). */
  border: { l: 0.4, chroma: 0.5, maxChroma: 0.05 },
  /** Main text. */
  text: { l: 0.97, chroma: 0.15, maxChroma: 0.015 },
  /** Secondary text (tagline, labels, source line). */
  muted: { l: 0.83, chroma: 0.3, maxChroma: 0.04 },
  /** Date markers in the legend (the palette primary, lifted to read on dark). */
  mark: { l: 0.83, chroma: 1, maxChroma: 0.12 },
} as const;

/** The primary action on the surround comes from the palette accent, lifted. */
const SURROUND_PRIMARY = { l: 0.79, maxChroma: 0.14 };
const SURROUND_PRIMARY_HOVER_L = 0.86;

/**
 * Custom properties of the surround (`--surround-*`). The primary action
 * (`--surround-primary`) is the palette accent at a light, fixed lightness, with
 * the surround's own deep tone as its text.
 */
export function surroundStyleVars(
  colors: Pick<CalendarColors, "primary" | "accent">,
): Record<string, string> {
  const primary = hexToOklch(colors.primary);
  const tone = ({
    l,
    chroma,
    maxChroma,
  }: (typeof SURROUND_TONES)[keyof typeof SURROUND_TONES]) =>
    oklchToHex({ l, c: Math.min(primary.c * chroma, maxChroma), h: primary.h });

  const bg = tone(SURROUND_TONES.bg);
  const accent = hexToOklch(colors.accent);
  const action = (l: number) =>
    oklchToHex({
      l,
      c: Math.min(accent.c, SURROUND_PRIMARY.maxChroma),
      h: accent.h,
    });
  const actionColor = action(SURROUND_PRIMARY.l);
  const actionText = meetsTextContrast(bg, actionColor)
    ? bg
    : getTextColor(actionColor);

  return {
    "--surround": bg,
    "--surround-raised": tone(SURROUND_TONES.raised),
    "--surround-border": tone(SURROUND_TONES.border),
    "--surround-foreground": tone(SURROUND_TONES.text),
    "--surround-muted": tone(SURROUND_TONES.muted),
    "--surround-mark": tone(SURROUND_TONES.mark),
    "--surround-primary": actionColor,
    "--surround-primary-hover": action(SURROUND_PRIMARY_HOVER_L),
    "--surround-primary-foreground": actionText,
  };
}
