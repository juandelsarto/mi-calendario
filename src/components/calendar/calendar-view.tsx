import { memo, useEffect, useMemo, useRef } from "react";

import type { FamilyDate } from "@/data/contract";
import type { WeekStart } from "@/domain/grid";
import type { Holiday } from "@/domain/holidays";
import { buildYearView, type ShowFlags } from "@/domain/merge";
import { useVisibleMonth } from "@/hooks/use-visible-month";
import { localeFor } from "@/i18n/calendar-intl";
import { es } from "@/i18n/es";
import type { BackgroundId } from "@/state/backgrounds";
import type { Language } from "@/state/preferences";

import { Month } from "./month";
import { MonthNavigator } from "./month-navigator";

interface CalendarViewProps {
  year: number;
  /** Month shown first (the current month when viewing the current year). */
  initialMonth: number;
  language: Language;
  weekStart: WeekStart;
  background: BackgroundId;
  dates: readonly FamilyDate[];
  datesReady: boolean;
  holidays: readonly Holiday[];
  show: ShowFlags;
  ownerName: string;
}

/**
 * The 12 months in a vertical scroll container of their own, with the
 * slideshow-style month navigator beside it (above it on narrow screens).
 */
function CalendarView({
  year,
  initialMonth,
  language,
  weekStart,
  background,
  dates,
  datesReady,
  holidays,
  show,
  ownerName,
}: CalendarViewProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const yearView = useMemo(
    () => buildYearView({ year, weekStart, dates, holidays, show }),
    [year, weekStart, dates, holidays, show],
  );
  const { currentMonth, scrollToMonth } = useVisibleMonth(
    scrollerRef,
    initialMonth,
    year,
  );

  // Start on the requested month whenever the year changes. Moves the container's scrollTop only.
  useEffect(() => {
    scrollToMonth(initialMonth, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year]);

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <MonthNavigator
        yearView={yearView}
        language={language}
        currentMonth={currentMonth}
        onSelect={scrollToMonth}
      />
      <div
        ref={scrollerRef}
        lang={localeFor(language)}
        role="region"
        aria-label={es.calendar.regionLabel}
        // The region scrolls, so it must be reachable with the keyboard.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="[container-type:size] relative min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset"
      >
        {yearView.months.map(({ month, weeks }) => (
          <section
            key={month}
            data-month={month}
            className="@container flex min-h-[100cqh] flex-col p-2 md:py-4 md:pr-6 md:pl-2"
          >
            {/* Screen-only sheet of paper on the dark surround; the grid itself stays on white. */}
            <div className="flex min-h-0 flex-1 flex-col rounded-lg bg-card p-3 text-card-foreground shadow-paper-on-dark md:p-5">
              <Month
                year={year}
                month={month}
                weeks={weeks}
                language={language}
                weekStart={weekStart}
                background={background}
                ownerName={ownerName}
                datesReady={datesReady}
              />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/** Memoized: re-renders only when its props change (see withStableParts). */
const MemoCalendarView = memo(CalendarView);
export { MemoCalendarView as CalendarView };
