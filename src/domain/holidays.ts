import { z } from "zod";

/**
 * Holiday kinds.
 *
 * Mapping from the ArgentinaDatos `tipo` field:
 * - `inamovible` -> "fixed"
 * - `trasladable` -> "movable"
 * - `puente` -> "bridge"
 * - anything else (for example a future "no laborable") -> "other".
 *   Unknown values are never silently treated as "fixed".
 */
export type HolidayType = "fixed" | "movable" | "bridge" | "other";

export interface Holiday {
  /** 1-12 */
  month: number;
  /** 1-31 */
  day: number;
  type: HolidayType;
  /** Official Spanish name, exactly as the source returns it. */
  name: string;
}

const API_TYPE_MAP: Readonly<Record<string, HolidayType>> = {
  inamovible: "fixed",
  trasladable: "movable",
  puente: "bridge",
};

export function mapApiType(apiType: string): HolidayType {
  return API_TYPE_MAP[apiType.trim().toLowerCase()] ?? "other";
}

function isRealDate(year: number, month: number, day: number): boolean {
  const probe = new Date(Date.UTC(year, month - 1, day));
  return probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day;
}

const apiEntrySchema = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tipo: z.string(),
  nombre: z.string().trim().min(1),
});

const apiResponseSchema = z.array(apiEntrySchema);

/** Orders holidays by month and day, then by name. Does not mutate. */
function sortHolidays(holidays: readonly Holiday[]): Holiday[] {
  return [...holidays].sort(
    (a, b) =>
      a.month - b.month || a.day - b.day || a.name.localeCompare(b.name),
  );
}

/**
 * Validates the raw ArgentinaDatos response for `year` and normalizes it.
 * Throws when the shape is wrong, a date does not exist or belongs to
 * another year.
 */
export function parseApiResponse(json: unknown, year: number): Holiday[] {
  const entries = apiResponseSchema.parse(json);
  const holidays = entries.map((entry): Holiday => {
    const [entryYear, month, day] = entry.fecha.split("-").map(Number) as [
      number,
      number,
      number,
    ];
    if (entryYear !== year || !isRealDate(entryYear, month, day)) {
      throw new Error(`Invalid holiday date for ${year}: ${entry.fecha}`);
    }
    return { month, day, type: mapApiType(entry.tipo), name: entry.nombre };
  });
  return sortHolidays(holidays);
}

const holidaySchema = z.object({
  month: z.number().int().min(1).max(12),
  day: z.number().int().min(1).max(31),
  type: z.enum(["fixed", "movable", "bridge", "other"]),
  name: z.string().min(1),
});

/** Shape of `src/data/holidays/snapshot.json` and of the localStorage cache. */
export const snapshotSchema = z.object({
  generatedAt: z.iso.datetime(),
  source: z.string(),
  years: z.record(z.string().regex(/^\d{4}$/), z.array(holidaySchema)),
});

export type HolidaySnapshot = z.infer<typeof snapshotSchema>;

export const holidayListSchema = z.array(holidaySchema);

/** Groups holidays by month (1-12). Every month is present, possibly empty. */
export function groupByMonth(
  holidays: readonly Holiday[],
): Record<number, Holiday[]> {
  const grouped: Record<number, Holiday[]> = {};
  for (let month = 1; month <= 12; month += 1) grouped[month] = [];
  for (const holiday of sortHolidays(holidays)) {
    grouped[holiday.month]?.push(holiday);
  }
  return grouped;
}

/**
 * Combines the bundled snapshot with a fresh network response.
 * The fresh data is authoritative: it replaces the snapshot entirely. An
 * empty fresh list is treated as suspicious and keeps the snapshot.
 */
export function mergeSnapshotWithFresh(
  snapshot: readonly Holiday[],
  fresh: readonly Holiday[],
): Holiday[] {
  if (fresh.length === 0) return sortHolidays(snapshot);
  const seen = new Set<string>();
  const unique: Holiday[] = [];
  for (const holiday of fresh) {
    const key = `${holiday.month}-${holiday.day}-${holiday.name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(holiday);
  }
  return sortHolidays(unique);
}
