import { ExternalLink } from "lucide-react";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import type { FamilyDate } from "@/data/contract";
import { weekdayOf } from "@/domain/dates";
import type { WeekStart } from "@/domain/grid";
import type { Holiday } from "@/domain/holidays";
import { buildMonthView, type ShowFlags } from "@/domain/merge";
import { monthName, weekdayNames } from "@/i18n/calendar-intl";
import { es } from "@/i18n/es";
import { cn } from "@/lib/utils";
import type { Language } from "@/state/preferences";

import { describeCell } from "./calendar/describe-cell";

interface ShowcaseProps {
  year: number;
  month: number;
  language: Language;
  weekStart: WeekStart;
  dates: readonly FamilyDate[];
  holidays: readonly Holiday[];
  show: ShowFlags;
  /** Where "Abrir la demo" leads (the same app, absolute URL with the state in the hash). */
  openHref: string;
}

/**
 * Read-only current month for very short frames (embedded previews and hover
 * cards). Compact on purpose: a single line per week (day number plus dots
 * instead of text) so the whole month fits without scrolling, even at 360x175.
 */
export function Showcase({
  year,
  month,
  language,
  weekStart,
  dates,
  holidays,
  show,
  openHref,
}: ShowcaseProps) {
  const weeks = useMemo(
    () => buildMonthView({ year, month, weekStart, dates, holidays, show }),
    [year, month, weekStart, dates, holidays, show],
  );
  const names = weekdayNames(language, weekStart);
  const monthLabel = `${monthName(language, year, month)} ${year}`;

  return (
    <div className="@container flex h-dvh flex-col gap-1 overflow-hidden bg-card px-2 py-1.5 @md:gap-2 @md:p-3">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <p className="min-w-0 truncate font-display text-sm text-foreground @md:text-lg">
          <span className="hidden @md:inline">{es.showcase.title} · </span>
          {monthLabel}
        </p>
        <Button
          asChild
          size="sm"
          className="h-7 shrink-0 rounded-md px-2.5 text-xs"
        >
          <a href={openHref} target="_blank" rel="noopener noreferrer">
            {es.showcase.open}
            <ExternalLink aria-hidden="true" />
          </a>
        </Button>
      </div>
      <table
        lang={language}
        className="min-h-0 w-full flex-1 table-fixed border-collapse"
      >
        <caption className="sr-only">{monthLabel}</caption>
        <thead>
          <tr>
            {names.map((name) => (
              <th
                key={name.long}
                scope="col"
                className="border border-border bg-calendar-secondary text-[10px] leading-4 font-semibold text-calendar-secondary-foreground @md:text-xs"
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
              {week.map((cell) => {
                if (!cell.inMonth) {
                  return (
                    <td
                      key={`${cell.month}-${cell.day}`}
                      className="border border-border"
                    />
                  );
                }
                const weekday = weekdayOf(cell.year, cell.month, cell.day);
                const isHoliday = cell.holidays.length > 0;
                return (
                  <td
                    key={`${cell.month}-${cell.day}`}
                    className={cn(
                      "relative border border-border p-0",
                      (weekday === 0 || weekday === 6) &&
                        "bg-calendar-secondary text-calendar-secondary-foreground",
                    )}
                  >
                    <span className="sr-only" lang="es">
                      {describeCell(cell)}
                    </span>
                    <div
                      aria-hidden="true"
                      className="flex items-center justify-center gap-0.5 text-[11px] leading-4 font-semibold @md:gap-1 @md:text-sm"
                    >
                      <span
                        className={cn(
                          "min-w-4 rounded-full px-0.5 text-center",
                          isHoliday &&
                            "bg-calendar-accent text-calendar-accent-foreground",
                        )}
                      >
                        {cell.day}
                      </span>
                      {cell.dates.length > 0 ? (
                        <span className="size-1.5 shrink-0 rounded-full bg-calendar-primary @md:size-2" />
                      ) : null}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
