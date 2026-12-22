import { z } from "zod";

import { DEFAULT_PALETTE_ID, PALETTES } from "@/domain/contrast";
import type { WeekStart } from "@/domain/grid";

import { BACKGROUND_IDS, DEFAULT_BACKGROUND_ID } from "./backgrounds";

export const STATE_SCHEMA_VERSION = 1;

export const FORMATS = ["a4", "agenda"] as const;
export const LANGUAGES = ["es", "en"] as const;
export const WEEK_STARTS = [
  "monday",
  "sunday",
] as const satisfies readonly WeekStart[];

export { DEFAULT_PALETTE_ID };
export type { WeekStart };

type PaletteIdValue = (typeof PALETTES)[number]["id"];
export const PALETTE_IDS = PALETTES.map((palette) => palette.id) as [
  PaletteIdValue,
  ...PaletteIdValue[],
];

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const COLOR_KEY_PATTERN = /^[a-zA-Z][a-zA-Z0-9-]{0,31}$/;
const MAX_COLOR_ENTRIES = 32;

export const formatSchema = z.enum(FORMATS);
export const languageSchema = z.enum(LANGUAGES);
export const weekStartSchema = z.enum(WEEK_STARTS);
export const yearSchema = z.number().int();
export const paletteSchema = z.enum(PALETTE_IDS);
export const hexColorSchema = z.string().regex(HEX_COLOR_PATTERN);
export const colorsSchema = z.record(
  z.string().regex(COLOR_KEY_PATTERN),
  hexColorSchema,
);
export const showSchema = z.object({
  holidays: z.boolean(),
  birthdays: z.boolean(),
  special: z.boolean(),
});

/** Strict shape of one profile's preferences (what normalization always produces). */
export const ownerPrefsSchema = z.object({
  year: yearSchema,
  weekStart: weekStartSchema,
  language: languageSchema,
  format: formatSchema,
  background: z.enum(BACKGROUND_IDS),
  palette: paletteSchema,
  colors: colorsSchema,
  show: showSchema,
});

export type OwnerPrefs = z.infer<typeof ownerPrefsSchema>;
export type Format = z.infer<typeof formatSchema>;
export type Language = z.infer<typeof languageSchema>;

/** Preferences shared by every profile; they survive a SEED_VERSION change. */
export interface GeneralPrefs {
  language: Language;
  weekStart: WeekStart;
}

export interface AppState {
  schema: typeof STATE_SCHEMA_VERSION;
  seed: number;
  activeOwner: string;
  general: GeneralPrefs;
  byOwner: Record<string, OwnerPrefs>;
}

export interface NormalizeContext {
  /** Today's year; the only valid years are this one and the next. */
  currentYear: number;
  seedVersion: number;
  /** Ids that exist in the seed. The first one is the default profile unless told otherwise. */
  ownerIds: readonly string[];
  defaultOwnerId?: string;
  backgroundIds?: readonly string[];
}

export const DEFAULT_GENERAL: GeneralPrefs = {
  language: "es",
  weekStart: "monday",
};

export function defaultOwnerPrefs(
  ctx: Pick<NormalizeContext, "currentYear">,
  general: GeneralPrefs = DEFAULT_GENERAL,
): OwnerPrefs {
  return {
    year: ctx.currentYear,
    weekStart: general.weekStart,
    language: general.language,
    format: "a4",
    background: DEFAULT_BACKGROUND_ID,
    palette: DEFAULT_PALETTE_ID,
    colors: {},
    show: { holidays: true, birthdays: true, special: true },
  };
}

export function defaultOwnerId(ctx: NormalizeContext): string {
  return ctx.defaultOwnerId ?? ctx.ownerIds[0] ?? "";
}

export function defaultState(ctx: NormalizeContext): AppState {
  return {
    schema: STATE_SCHEMA_VERSION,
    seed: ctx.seedVersion,
    activeOwner: defaultOwnerId(ctx),
    general: { ...DEFAULT_GENERAL },
    byOwner: {},
  };
}

type Plain = Record<string, unknown>;

function isPlain(value: unknown): value is Plain {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pick<T>(schema: z.ZodType<T>, value: unknown, fallback: T): T {
  const result = schema.safeParse(value);
  return result.success ? result.data : fallback;
}

/**
 * Upgrades a raw stored value to the current schema version.
 * Returns null when the value cannot be understood (non-object, or from a newer version).
 * A missing `schema` is treated as version 0, whose shape is the same minus the version tag.
 */
export function migrate(raw: unknown): Plain | null {
  if (!isPlain(raw)) return null;
  const version = raw.schema === undefined ? 0 : raw.schema;
  if (typeof version !== "number" || !Number.isInteger(version)) return null;
  if (version > STATE_SCHEMA_VERSION || version < 0) return null;
  let current: Plain = raw;
  if (version === 0) current = { ...current, schema: 1 };
  return current;
}

function normalizeColors(value: unknown): Record<string, string> {
  if (!isPlain(value)) return {};
  const out: Record<string, string> = {};
  let count = 0;
  for (const [key, color] of Object.entries(value)) {
    if (count >= MAX_COLOR_ENTRIES) break;
    if (
      COLOR_KEY_PATTERN.test(key) &&
      typeof color === "string" &&
      HEX_COLOR_PATTERN.test(color)
    ) {
      out[key] = color;
      count += 1;
    }
  }
  return out;
}

/** Keeps every valid field of `raw` and replaces each invalid one with its fallback. */
export function normalizeOwnerPrefs(
  raw: unknown,
  ctx: Pick<NormalizeContext, "currentYear" | "backgroundIds">,
  fallback: OwnerPrefs = defaultOwnerPrefs(ctx),
): OwnerPrefs {
  if (!isPlain(raw)) return { ...fallback, colors: { ...fallback.colors } };
  const backgroundIds = ctx.backgroundIds ?? BACKGROUND_IDS;
  const year =
    typeof raw.year === "number" &&
    Number.isInteger(raw.year) &&
    (raw.year === ctx.currentYear || raw.year === ctx.currentYear + 1)
      ? raw.year
      : fallback.year;
  const background =
    typeof raw.background === "string" &&
    backgroundIds.includes(raw.background) &&
    (BACKGROUND_IDS as readonly string[]).includes(raw.background)
      ? (raw.background as OwnerPrefs["background"])
      : fallback.background;
  const show = isPlain(raw.show) ? raw.show : {};
  return {
    year,
    weekStart: pick(weekStartSchema, raw.weekStart, fallback.weekStart),
    language: pick(languageSchema, raw.language, fallback.language),
    format: pick(formatSchema, raw.format, fallback.format),
    background,
    palette: pick(paletteSchema, raw.palette, fallback.palette),
    colors:
      raw.colors === undefined
        ? { ...fallback.colors }
        : normalizeColors(raw.colors),
    show: {
      holidays: pick(z.boolean(), show.holidays, fallback.show.holidays),
      birthdays: pick(z.boolean(), show.birthdays, fallback.show.birthdays),
      special: pick(z.boolean(), show.special, fallback.show.special),
    },
  };
}

function shallowEqual(
  a: Readonly<Record<string, unknown>>,
  b: Readonly<Record<string, unknown>>,
): boolean {
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && a[key] === b[key])
  );
}

/**
 * `next` with the nested objects (`show`, `colors`) of `previous` reused when their
 * content did not change, or `previous` itself when nothing changed. Keeping those
 * references stable lets memoized views (the 12-month grid, the print tree) skip
 * work when only an unrelated field changed, e.g. while dragging a color picker.
 */
export function withStableParts(
  next: OwnerPrefs,
  previous: OwnerPrefs,
): OwnerPrefs {
  const show = shallowEqual(next.show, previous.show)
    ? previous.show
    : next.show;
  const colors = shallowEqual(next.colors, previous.colors)
    ? previous.colors
    : next.colors;
  const stable = { ...next, show, colors };
  return shallowEqual(stable, previous) ? previous : stable;
}

/** Turns anything (parsed JSON, migrated or not) into a valid AppState. Never throws. */
export function normalizeState(raw: unknown, ctx: NormalizeContext): AppState {
  const base = defaultState(ctx);
  const migrated = migrate(raw);
  if (!migrated) return base;

  const rawGeneral = isPlain(migrated.general) ? migrated.general : {};
  const general: GeneralPrefs = {
    language: pick(languageSchema, rawGeneral.language, base.general.language),
    weekStart: pick(
      weekStartSchema,
      rawGeneral.weekStart,
      base.general.weekStart,
    ),
  };

  // Owner ids may have changed with the seed: drop per-owner data, keep general prefs.
  if (migrated.seed !== ctx.seedVersion) return { ...base, general };

  const byOwner: Record<string, OwnerPrefs> = {};
  if (isPlain(migrated.byOwner)) {
    for (const ownerId of ctx.ownerIds) {
      if (Object.hasOwn(migrated.byOwner, ownerId)) {
        byOwner[ownerId] = normalizeOwnerPrefs(
          migrated.byOwner[ownerId],
          ctx,
          defaultOwnerPrefs(ctx, general),
        );
      }
    }
  }
  const activeOwner =
    typeof migrated.activeOwner === "string" &&
    ctx.ownerIds.includes(migrated.activeOwner)
      ? migrated.activeOwner
      : base.activeOwner;

  return { ...base, activeOwner, general, byOwner };
}

/** Preferences of a profile, falling back to defaults built from the general prefs. */
export function prefsFor(
  state: AppState,
  ownerId: string,
  ctx: Pick<NormalizeContext, "currentYear">,
): OwnerPrefs {
  return state.byOwner[ownerId] ?? defaultOwnerPrefs(ctx, state.general);
}
