import type { MonthCell } from "@/domain/merge";
import { dayAndMonth } from "@/i18n/calendar-intl";
import { es } from "@/i18n/es";

const POSITION_TEXT = {
  single: "",
  start: es.calendar.rangeStart,
  middle: es.calendar.rangeMiddle,
  end: es.calendar.rangeEnd,
} as const;

/**
 * Full spoken text of a day cell (always Spanish, like the rest of the UI), for example
 * "9 de julio, feriado inamovible: Día de la Independencia; cumpleaños: Cumple de Ana".
 */
export function describeCell(cell: MonthCell): string {
  const when = dayAndMonth("es", cell.year, cell.month, cell.day);
  const details: string[] = [];
  for (const holiday of cell.holidays) {
    details.push(
      `${es.holidayTypes[holiday.type].toLowerCase()}: ${holiday.name}`,
    );
  }
  for (const date of cell.dates) {
    const position = POSITION_TEXT[date.position];
    const label = es.dateTypes[date.type].toLowerCase();
    details.push(
      position
        ? `${label}: ${date.name} (${position})`
        : `${label}: ${date.name}`,
    );
  }
  return details.length > 0 ? `${when}, ${details.join("; ")}` : when;
}
