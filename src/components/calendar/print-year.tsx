import { useMemo, type CSSProperties } from "react";

import type { FamilyDate } from "@/data/contract";
import type { WeekStart } from "@/domain/grid";
import type { Holiday } from "@/domain/holidays";
import { buildYearView, type MonthCell, type ShowFlags } from "@/domain/merge";
import { buildPageCss } from "@/domain/print-format";
import { showsRangeLabel, sortedByLane } from "@/domain/range-label";
import { localeFor, monthName, weekdayNames } from "@/i18n/calendar-intl";
import { es } from "@/i18n/es";
import type { BackgroundId } from "@/state/backgrounds";
import type { Format, Language } from "@/state/preferences";

import { backgroundStyle, hasCelebration } from "./day-cell";
import { DATE_ICONS, HOLIDAY_ICONS } from "./icons";

interface PrintYearProps {
  year: number;
  language: Language;
  weekStart: WeekStart;
  background: BackgroundId;
  format: Format;
  dates: readonly FamilyDate[];
  holidays: readonly Holiday[];
  show: ShowFlags;
  /** Calendar color custom properties (`--calendar-*`). */
  style?: CSSProperties;
}

function PrintCell({
  cell,
  background,
  weekStart,
}: {
  cell: MonthCell;
  background: BackgroundId;
  weekStart: WeekStart;
}) {
  if (!cell.inMonth) return <td className="print-cell print-cell-outside" />;
  const classes = ["print-cell"];
  if (cell.holidays.length > 0) classes.push("print-cell-holiday");
  return (
    <td
      className={classes.join(" ")}
      style={backgroundStyle(background, hasCelebration(cell))}
    >
      <span className="print-day">{cell.day}</span>
      <ul className="print-entries">
        {cell.holidays.map((holiday) => {
          const Icon = HOLIDAY_ICONS[holiday.type];
          return (
            <li
              key={`${holiday.name}-${holiday.type}`}
              className="print-entry print-entry-holiday"
            >
              <Icon aria-hidden="true" className="print-icon" />
              <span>{holiday.name}</span>
            </li>
          );
        })}
        {sortedByLane(cell.dates).map((date) => {
          const Icon = DATE_ICONS[date.type];
          const showLabel = showsRangeLabel({
            year: cell.year,
            month: cell.month,
            day: cell.day,
            position: date.position,
            weekStart,
          });
          return (
            <li
              key={date.id}
              className={
                date.position === "single"
                  ? "print-entry"
                  : "print-entry print-entry-range"
              }
            >
              {showLabel ? (
                <>
                  <Icon aria-hidden="true" className="print-icon" />
                  <span>{date.name}</span>
                </>
              ) : (
                <span className="print-icon" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ul>
    </td>
  );
}

/**
 * The whole year as a plain print-only tree: one month per page, sized in mm.
 * Hidden on screen (see styles/print.css); it does not reuse the screen slides.
 */
export function PrintYear({
  year,
  language,
  weekStart,
  background,
  format,
  dates,
  holidays,
  show,
  style,
}: PrintYearProps) {
  const yearView = useMemo(
    () => buildYearView({ year, weekStart, dates, holidays, show }),
    [year, weekStart, dates, holidays, show],
  );
  const names = weekdayNames(language, weekStart);

  return (
    <div
      className="print-year"
      lang={localeFor(language)}
      style={style}
      data-format={format}
    >
      <style>{buildPageCss(format)}</style>
      {yearView.months.map(({ month, weeks }) => (
        <section key={month} className="print-page" data-print-page={month}>
          <h2 className="print-title">
            {monthName(language, year, month)} {year}
          </h2>
          <table className="print-table">
            <thead>
              <tr>
                {names.map((name) => (
                  <th key={name.long} scope="col" className="print-weekday">
                    <abbr title={name.long}>{name.short}</abbr>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((week) => (
                <tr key={`${week[0]?.month}-${week[0]?.day}`}>
                  {week.map((cell) => (
                    <PrintCell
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
          <p className="print-footer">{es.print.footer}</p>
        </section>
      ))}
    </div>
  );
}
