import { memo, type CSSProperties } from "react";

import type { Month as MonthNumber } from "@/domain/dates";
import type { WeekStart } from "@/domain/grid";
import type { MonthView } from "@/domain/merge";
import { monthEntries } from "@/domain/month-entries";
import { monthName, weekdayNames } from "@/i18n/calendar-intl";
import { es, format } from "@/i18n/es";
import type { BackgroundId } from "@/state/backgrounds";
import type { Language } from "@/state/preferences";

import { DayCell, type MonthVariant } from "./day-cell";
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

interface MonthGridProps {
  title: string;
  weeks: MonthView;
  language: Language;
  weekStart: WeekStart;
  background: BackgroundId;
  variant: MonthVariant;
}

/**
 * The month as a table laid out with CSS grid (styles/month.css): only the weeks
 * that hold days of the month, every row the same height. Explicit ARIA roles keep
 * the table semantics that a non-table `display` would otherwise drop.
 */
function MonthGrid({
  title,
  weeks,
  language,
  weekStart,
  background,
  variant,
}: MonthGridProps) {
  const names = weekdayNames(language, weekStart);
  return (
    <>
      {/* The visible title is a real heading (h1 > h2 > h3); the caption names the table. */}
      <h2 className="month-title font-display">{title}</h2>
      <table
        role="table"
        className="month"
        data-variant={variant}
        style={{ "--month-rows": weeks.length } as CSSProperties}
      >
        <caption className="sr-only">{title}</caption>
        {/* Explicit roles: display: grid would otherwise drop the table semantics in some browsers. */}
        {/* eslint-disable-next-line jsx-a11y/no-redundant-roles */}
        <thead role="rowgroup" className="month-head">
          <tr role="row" className="month-row">
            {names.map((name) => (
              <th
                key={name.long}
                role="columnheader"
                scope="col"
                className="month-weekday"
              >
                <abbr title={name.long}>{name.short}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        {/* eslint-disable-next-line jsx-a11y/no-redundant-roles */}
        <tbody role="rowgroup" className="month-body">
          {weeks.map((week) => (
            <tr
              key={`${week[0]?.month}-${week[0]?.day}`}
              role="row"
              className="month-row"
            >
              {week.map((cell) => (
                <DayCell
                  key={`${cell.month}-${cell.day}`}
                  cell={cell}
                  background={background}
                  weekStart={weekStart}
                  variant={variant}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function dayRange(startDay: number, endDay: number): string {
  return startDay === endDay ? String(startDay) : `${startDay}–${endDay}`;
}

function Month({
  year,
  month,
  weeks,
  language,
  weekStart,
  background,
  ownerName,
  datesReady,
}: MonthProps) {
  const entries = monthEntries(weeks);
  const hasDates = weeks.some((week) =>
    week.some((cell) => cell.inMonth && cell.dates.length > 0),
  );

  return (
    <div className="@container/month flex flex-1 flex-col gap-3">
      <MonthGrid
        title={`${monthName(language, year, month)} ${year}`}
        weeks={weeks}
        language={language}
        weekStart={weekStart}
        background={background}
        variant="screen"
      />

      {datesReady && !hasDates ? (
        <p className="text-sm text-muted-foreground">
          {format(es.calendar.emptyMonth, { owner: ownerName })}
        </p>
      ) : null}

      {entries.length > 0 ? (
        <section
          className="@min-[30rem]/month:hidden"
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

/** Memoized: re-renders only when its props change (see withStableParts). */
const MemoMonthGrid = memo(MonthGrid);
export { MemoMonthGrid as MonthGrid };

/** Memoized: re-renders only when its props change (see withStableParts). */
const MemoMonth = memo(Month);
export { MemoMonth as Month };
