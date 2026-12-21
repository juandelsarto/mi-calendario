/** WCAG 2.x contrast helpers, curated palettes and text color selection. */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** Minimum ratio for normal text (WCAG AA). */
export const TEXT_CONTRAST_MIN = 4.5;
/** Minimum ratio for non-text indicators (WCAG 1.4.11). */
export const NON_TEXT_CONTRAST_MIN = 3;

/** Dark text tone, mirrors --palette-ink-900 in src/index.css. */
export const TEXT_DARK = "#14202b";
/** Light text tone, mirrors --palette-white in src/index.css. */
export const TEXT_LIGHT = "#ffffff";
/**
 * Last resort. With TEXT_DARK and TEXT_LIGHT alone the worst case is about
 * 4.07:1 (mid-tone backgrounds), below AA. Black/white always reach 4.58:1.
 */
const TEXT_BLACK = "#000000";

/** Background of a calendar cell, used for non-text contrast checks. */
export const CELL_BACKGROUND = "#ffffff";

const HEX_PATTERN = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i;

/** Parses `#rgb`, `#rrggbb` (with or without `#`). Returns null when invalid. */
export function parseHex(value: string): Rgb | null {
  const match = HEX_PATTERN.exec(value.trim());
  if (!match) return null;
  let hex = match[1] as string;
  if (hex.length === 3) {
    hex = [...hex].map((char) => char + char).join("");
  }
  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };
}

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** Relative luminance (0 to 1) of a color. */
export function relativeLuminance({ r, g, b }: Rgb): number {
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

function requireRgb(hex: string): Rgb {
  const rgb = parseHex(hex);
  if (!rgb) throw new Error(`Invalid hex color: ${hex}`);
  return rgb;
}

/** Contrast ratio (1 to 21) between two hex colors. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(requireRgb(a));
  const lb = relativeLuminance(requireRgb(b));
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Picks the text color for a background: the dark or light tone with the higher
 * ratio, falling back to pure black when neither reaches AA.
 */
export function getTextColor(background: string): string {
  const dark = contrastRatio(background, TEXT_DARK);
  const light = contrastRatio(background, TEXT_LIGHT);
  const [best, ratio] = dark >= light ? [TEXT_DARK, dark] : [TEXT_LIGHT, light];
  if (ratio >= TEXT_CONTRAST_MIN) return best;
  return contrastRatio(background, TEXT_BLACK) >= light
    ? TEXT_BLACK
    : TEXT_LIGHT;
}

export function meetsTextContrast(a: string, b: string): boolean {
  return contrastRatio(a, b) >= TEXT_CONTRAST_MIN;
}

/** True when two colors reach 3:1, enough for non-text indicators. */
export function meetsNonTextContrast(a: string, b: string): boolean {
  return contrastRatio(a, b) >= NON_TEXT_CONTRAST_MIN;
}

export type PaletteId =
  "ocean" | "forest" | "plum" | "terracotta" | "slate" | "teal";

export interface Palette {
  id: PaletteId;
  /** Titles, borders and text-bearing accents. */
  primary: string;
  /** Soft fills (weekends, headers). */
  secondary: string;
  /** Holiday and birthday indicators. */
  accent: string;
}

export const PALETTES: readonly Palette[] = [
  { id: "ocean", primary: "#1f4e79", secondary: "#dbe8f5", accent: "#c2410c" },
  { id: "forest", primary: "#1e5b3a", secondary: "#dcefe2", accent: "#b45309" },
  { id: "plum", primary: "#6b2d73", secondary: "#f0e1f3", accent: "#0f766e" },
  {
    id: "terracotta",
    primary: "#9a3412",
    secondary: "#fde8dc",
    accent: "#1d4ed8",
  },
  { id: "slate", primary: "#334155", secondary: "#e2e8f0", accent: "#be123c" },
  { id: "teal", primary: "#115e59", secondary: "#d5f0ee", accent: "#a21caf" },
];

export const DEFAULT_PALETTE_ID: PaletteId = "ocean";
