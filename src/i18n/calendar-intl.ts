import type { Month } from "@/domain/dates";
import type { WeekStart } from "@/domain/grid";
import type { Language } from "@/state/preferences";

/** BCP 47 locale used for month and weekday names of the calendar. */
export function localeFor(language: Language): string {
  return language === "en" ? "en-US" : "es-AR";
}

function formatUtc(
  language: Language,
  options: Intl.DateTimeFormatOptions,
  year: number,
  month: Month,
  day: number,
): string {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return new Intl.DateTimeFormat(localeFor(language), {
    ...options,
    timeZone: "UTC",
  }).format(date);
}

export function capitalize(text: string, language: Language): string {
  const locale = localeFor(language);
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

/** "enero" / "January" */
export function monthName(
  language: Language,
  year: number,
  month: Month,
): string {
  return capitalize(
    formatUtc(language, { month: "long" }, year, month, 1),
    language,
  );
}

/** "ene" / "Jan" */
export function monthShortName(
  language: Language,
  year: number,
  month: Month,
): string {
  return capitalize(
    formatUtc(language, { month: "short" }, year, month, 1).replace(".", ""),
    language,
  );
}

/** "9 de julio" / "July 9" */
export function dayAndMonth(
  language: Language,
  year: number,
  month: Month,
  day: number,
): string {
  return formatUtc(
    language,
    { day: "numeric", month: "long" },
    year,
    month,
    day,
  );
}

export interface WeekdayName {
  /** Full name, used as the `abbr` of the column header. */
  long: string;
  /** Short label shown in the header cell. */
  short: string;
}

/** Seven weekday names in column order. 2023-01-01 was a Sunday. */
export function weekdayNames(
  language: Language,
  weekStart: WeekStart,
): WeekdayName[] {
  const names = Array.from({ length: 7 }, (_, weekday) => ({
    long: capitalize(
      formatUtc(language, { weekday: "long" }, 2023, 1, 1 + weekday),
      language,
    ),
    short: capitalize(
      formatUtc(language, { weekday: "short" }, 2023, 1, 1 + weekday).replace(
        ".",
        "",
      ),
      language,
    ),
  }));
  return weekStart === "monday" ? [...names.slice(1), names[0]!] : names;
}

/** dd/mm/yyyy from an ISO date-time, in Argentina's time zone. */
export function formatDataDate(iso: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(new Date(iso));
}

/** dd/mm from an ISO date-time. */
export function formatDataDay(iso: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(new Date(iso));
}
