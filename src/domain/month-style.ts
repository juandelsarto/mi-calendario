/**
 * Look of a month-grid cell (the restored "old" month style): which fill a day
 * gets and which text color keeps WCAG AA on it. Shared by screen and print.
 */
import {
  TEXT_LIGHT,
  getTextColor,
  meetsTextContrast,
  parseHex,
} from "./contrast";

import type { HolidayType } from "./holidays";
import type { MonthCell } from "./merge";

/** Opacity of the palette's soft color behind every in-month day. */
export const TINT_OPACITY = 0.6;

/** Flat fill of the adjacent-month days that complete the first and last weeks. */
export const OUTSIDE_FILL = "#e6e8eb";

/**
 * Fixed holiday fills, independent of the palette so the kind of holiday reads
 * the same in every calendar: soft red (immovable), warm yellow (movable),
 * vintage sage green (bridge) and lavender (any other kind).
 */
export const HOLIDAY_FILLS: Readonly<Record<HolidayType, string>> = {
  fixed: "#f4a196",
  movable: "#f6d46b",
  bridge: "#a9c79f",
  other: "#d5cbea",
};

/** Deep red under the hearts pattern of an anniversary; white text on top. */
export const ANNIVERSARY_FILL = "#a8192e";
export const ANNIVERSARY_INK = TEXT_LIGHT;

/** Order in which a holiday kind wins the cell when several fall on one day. */
const HOLIDAY_PRIORITY: readonly HolidayType[] = [
  "fixed",
  "movable",
  "bridge",
  "other",
];

export type CellKind =
  "outside" | "holiday" | "anniversary" | "birthday" | "special" | "plain";

export interface CellLook {
  kind: CellKind;
  /** Set for holiday cells: the kind that colors the cell. */
  holidayType?: HolidayType;
  /** Solid fill for kinds with a fixed color (holidays, anniversaries). */
  fill?: string;
  /** Text color with at least 4.5:1 on `fill`. */
  ink?: string;
}

function leadingHoliday(cell: MonthCell): HolidayType | undefined {
  return HOLIDAY_PRIORITY.find((type) =>
    cell.holidays.some((holiday) => holiday.type === type),
  );
}

/**
 * The look of a day. Priority: holiday, anniversary, birthday, single-day special
 * date, plain. Multi-day dates never color the cell: they are drawn as range bars.
 */
export function cellLook(cell: MonthCell): CellLook {
  if (!cell.inMonth) return { kind: "outside" };
  const holidayType = leadingHoliday(cell);
  if (holidayType) {
    const fill = HOLIDAY_FILLS[holidayType];
    return { kind: "holiday", holidayType, fill, ink: getTextColor(fill) };
  }
  const singles = cell.dates.filter((date) => date.position === "single");
  if (singles.some((date) => date.type === "anniversary")) {
    return {
      kind: "anniversary",
      fill: ANNIVERSARY_FILL,
      ink: ANNIVERSARY_INK,
    };
  }
  if (singles.some((date) => date.type === "birthday")) {
    return { kind: "birthday" };
  }
  if (singles.some((date) => date.type === "special")) {
    return { kind: "special" };
  }
  return { kind: "plain" };
}

/** Kinds whose notes sit beside the day number instead of below it. */
export function isSplitLayout(kind: CellKind): boolean {
  return kind === "holiday" || kind === "birthday" || kind === "anniversary";
}

/** `color` painted at `alpha` over `base` (both `#rrggbb`), as an opaque hex. */
export function blendOver(color: string, base: string, alpha: number): string {
  const top = parseHex(color);
  const bottom = parseHex(base);
  if (!top || !bottom) throw new Error(`Invalid hex color: ${color} / ${base}`);
  const channel = (a: number, b: number) =>
    Math.round(a * alpha + b * (1 - alpha))
      .toString(16)
      .padStart(2, "0");
  return `#${channel(top.r, bottom.r)}${channel(top.g, bottom.g)}${channel(top.b, bottom.b)}`;
}

export interface MonthColors {
  primary: string;
  secondary: string;
}

/**
 * Text colors of the month grid for the given palette. The palette's primary
 * color is used when it reaches AA; otherwise the best dark/light tone.
 * `--month-ink` sits on the tinted days, `--month-heading` on white.
 */
export function monthColorVars({
  primary,
  secondary,
}: MonthColors): Record<string, string> {
  const white = "#ffffff";
  const tint = blendOver(secondary, white, TINT_OPACITY);
  return {
    "--month-ink": meetsTextContrast(primary, tint)
      ? primary
      : getTextColor(tint),
    "--month-heading": meetsTextContrast(primary, white)
      ? primary
      : getTextColor(white),
  };
}
