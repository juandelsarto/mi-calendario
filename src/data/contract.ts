export type OwnerId = string;

/** Profile flavour. The UI uses it to adapt legends and toggles (e.g. "work" has no birthdays). */
export type OwnerKind = "family" | "teen" | "work";

export interface Owner {
  id: OwnerId;
  /** Display label shown in the profile selector (demo content, Spanish). */
  name: string;
  kind: OwnerKind;
}

export type DateType = "birthday" | "anniversary" | "special";

export interface MonthDay {
  /** 1-12 */
  month: number;
  /** 1-31 */
  day: number;
}

/**
 * A recurring yearly date. No year is stored: dates repeat every year and no ages are computed.
 * A Feb 29 date is shown on Feb 28 in non-leap years (handled by the domain layer).
 */
export interface FamilyDate {
  id: string;
  type: DateType;
  /** Demo content, e.g. "Cumple de Elena". */
  name: string;
  month: number;
  day: number;
  /** End of a range (inclusive). In v1.3 a range never leaves its starting month. */
  until?: MonthDay;
  /** Profiles in which this date appears. */
  ownerIds: OwnerId[];
}

export interface CalendarDataSource {
  listOwners(): Promise<Owner[]>;
  /** Dates of one profile only (no union with other profiles). Unknown id resolves to []. */
  datesFor(ownerId: OwnerId): Promise<FamilyDate[]>;
  // v2 (out of scope): saveDate(ownerId, date) will live in this same contract.
}
