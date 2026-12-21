import { DATES, OWNERS } from "./seed";

import type { CalendarDataSource, FamilyDate, Owner } from "../contract";

function clone(date: FamilyDate): FamilyDate {
  return {
    ...date,
    ...(date.until ? { until: { ...date.until } } : {}),
    ownerIds: [...date.ownerIds],
  };
}

function byCalendarOrder(a: FamilyDate, b: FamilyDate): number {
  return a.month - b.month || a.day - b.day || a.id.localeCompare(b.id);
}

/**
 * Read-only, in-memory data source over the seed.
 * Each profile returns only the dates that list it in `ownerIds` (no union of other profiles).
 */
export function createLocalDataSource(
  owners: readonly Owner[] = OWNERS,
  dates: readonly FamilyDate[] = DATES,
): CalendarDataSource {
  return {
    listOwners: () => Promise.resolve(owners.map((owner) => ({ ...owner }))),
    datesFor: (ownerId) =>
      Promise.resolve(
        dates
          .filter((date) => date.ownerIds.includes(ownerId))
          .map(clone)
          .sort(byCalendarOrder),
      ),
  };
}
