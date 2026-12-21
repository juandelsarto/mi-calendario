import type { Month as MonthNumber } from "@/domain/dates";
import type { WeekStart } from "@/domain/grid";
import type { MonthView } from "@/domain/merge";
import { monthEntries } from "@/domain/month-entries";
import { monthName, weekdayNames } from "@/i18n/calendar-intl";
import { es, format } from "@/i18n/es";
import type { BackgroundId } from "@/state/backgrounds";
import type { Language } from "@/state/preferences";

import { DayCell } from "./day-cell";
import { DATE_ICONS, HOLIDAY_ICONS } from "./icons";

interface MonthProps {
  year: number;
  month: MonthNumber;
  weeks: MonthView;
  language: Language;
  weekStart: WeekStart;
  background: BackgroundId;
  ownerName: string;
  /** False while the profile's dates are loading: hides the empty message. */
  datesReady: boolean;
}

function dayRange(startDay: number, endDay: number): string {
  return startDay === endDay ? String(startDay) : `${startDay}–${endDay}`;
}

export function Month({
  year,
  month,
  weeks,
  language,
  weekStart,
  background,
  ownerName,
  datesReady,
}: MonthProps) {
  const names = weekdayNames(language, weekStart);
  const entries = monthEntries(weeks);
  const hasDates = weeks.some((week) =>
    week.some((cell) => cell.inMonth && cell.dates.length > 0),
  );

  return (
    <div className="flex flex-1 flex-col gap-3">
      <table className="min-h-72 w-full flex-1 table-fixed border-collapse">
        <caption className="pb-2 text-left text-2xl font-bold text-calendar-primary">
          {monthName(language, year, month)} {year}
        </caption>
        <thead>
          <tr>
            {names.map((name) => (
              <th
                key={name.long}
                scope="col"
                className="border border-border bg-calendar-secondary px-1 py-1.5 text-xs font-semibold text-calendar-secondary-foreground"
              >
                <abbr title={name.long} className="no-underline">
                  {name.short}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={`${week[0]?.month}-${week[0]?.day}`}>
              {week.map((cell) => (
                <DayCell
                  key={`${cell.month}-${cell.day}`}
                  cell={cell}
                  background={background}
                  weekStart={weekStart}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {datesReady && !hasDates ? (
        <p className="text-sm text-muted-foreground">
          {format(es.calendar.emptyMonth, { owner: ownerName })}
        </p>
      ) : null}

      {entries.length > 0 ? (
        <section
          className="@lg:hidden"
          aria-label={es.calendar.monthDatesTitle}
        >
          <h3 className="mb-1 text-sm font-semibold">
            {es.calendar.monthDatesTitle}
          </h3>
          <ul className="flex flex-col gap-1 text-sm">
            {entries.map((entry) => {
              const Icon =
                entry.kind === "holiday"
                  ? HOLIDAY_ICONS[entry.holidayType]
                  : DATE_ICONS[entry.dateType];
              const typeLabel =
                entry.kind === "holiday"
                  ? es.holidayTypes[entry.holidayType]
                  : es.dateTypes[entry.dateType];
              return (
                <li
                  key={`${entry.kind}-${entry.startDay}-${entry.name}`}
                  className="flex items-start gap-2"
                >
                  <Icon
                    aria-hidden="true"
                    className={
                      entry.kind === "holiday"
                        ? "mt-0.5 size-4 shrink-0 text-calendar-accent"
                        : "mt-0.5 size-4 shrink-0 text-calendar-primary"
                    }
                  />
                  <span>
                    <span className="font-semibold">
                      {dayRange(entry.startDay, entry.endDay)}
                    </span>{" "}
                    · {entry.name}{" "}
                    <span className="text-muted-foreground">({typeLabel})</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
