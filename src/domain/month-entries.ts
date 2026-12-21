import type { DateType } from "@/data/contract";

import type { HolidayType } from "./holidays";
import type { MonthView } from "./merge";

export type MonthEntry =
  | {
      kind: "holiday";
      holidayType: HolidayType;
      name: string;
      startDay: number;
      endDay: number;
    }
  | {
      kind: "date";
      dateType: DateType;
      name: string;
      startDay: number;
      endDay: number;
    };

/**
 * Flat list of everything that happens in a month, ordered by day.
 * A multi-day date appears once, with its first and last day.
 */
export function monthEntries(view: MonthView): MonthEntry[] {
  const entries: MonthEntry[] = [];
  const open = new Map<string, Extract<MonthEntry, { kind: "date" }>>();
  for (const week of view) {
    for (const cell of week) {
      if (!cell.inMonth) continue;
      for (const holiday of cell.holidays) {
        entries.push({
          kind: "holiday",
          holidayType: holiday.type,
          name: holiday.name,
          startDay: cell.day,
          endDay: cell.day,
        });
      }
      for (const date of cell.dates) {
        const existing = open.get(date.id);
        if (existing) {
          existing.endDay = cell.day;
        } else {
          const entry: Extract<MonthEntry, { kind: "date" }> = {
            kind: "date",
            dateType: date.type,
            name: date.name,
            startDay: cell.day,
            endDay: cell.day,
          };
          open.set(date.id, entry);
          entries.push(entry);
        }
      }
    }
  }
  return entries.sort(
    (a, b) => a.startDay - b.startDay || a.name.localeCompare(b.name),
  );
}
