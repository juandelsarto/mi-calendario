import { useEffect, useRef } from "react";

import type { Month } from "@/domain/dates";
import type { YearView } from "@/domain/merge";
import { monthName, monthShortName } from "@/i18n/calendar-intl";
import { es } from "@/i18n/es";
import { cn } from "@/lib/utils";
import type { Language } from "@/state/preferences";

import { MonthThumbnail } from "./month-thumbnail";

interface MonthNavigatorProps {
  yearView: YearView;
  language: Language;
  currentMonth: Month;
  onSelect: (month: Month) => void;
}

/**
 * Slideshow-style month navigator: a vertical rail on the left (md and up) or a
 * horizontal strip on top (below md). Thumbnails are decorative; each button is
 * named by its month.
 */
export function MonthNavigator({
  yearView,
  language,
  currentMonth,
  onSelect,
}: MonthNavigatorProps) {
  const navRef = useRef<HTMLElement>(null);

  // Keep the current thumbnail inside the navigator without scrollIntoView,
  // which could move the host page when the demo runs inside an iframe.
  useEffect(() => {
    const nav = navRef.current;
    const button = nav?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!nav || !button) return;
    const navBox = nav.getBoundingClientRect();
    const box = button.getBoundingClientRect();
    if (box.top < navBox.top) nav.scrollTop -= navBox.top - box.top + 8;
    else if (box.bottom > navBox.bottom)
      nav.scrollTop += box.bottom - navBox.bottom + 8;
    if (box.left < navBox.left) nav.scrollLeft -= navBox.left - box.left + 8;
    else if (box.right > navBox.right)
      nav.scrollLeft += box.right - navBox.right + 8;
  }, [currentMonth]);

  return (
    <nav
      ref={navRef}
      aria-label={es.calendar.monthsNav}
      className="relative shrink-0 overflow-x-auto border-b border-border bg-muted/40 p-2 md:w-32 md:overflow-x-hidden md:overflow-y-auto md:border-r md:border-b-0"
    >
      <ul className="flex gap-2 md:flex-col">
        {yearView.months.map(({ month, weeks }) => {
          const isCurrent = month === currentMonth;
          return (
            <li key={month} className="w-20 shrink-0 md:w-full">
              <button
                type="button"
                onClick={() => onSelect(month)}
                aria-current={isCurrent ? "true" : undefined}
                className={cn(
                  "flex w-full flex-col items-center gap-1 rounded-md border-2 border-transparent p-1 text-xs font-medium outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                  isCurrent && "border-primary bg-card",
                )}
              >
                <MonthThumbnail weeks={weeks} />
                <span className="sr-only">
                  {monthName(language, yearView.year, month)}
                </span>
                <span aria-hidden="true">
                  {monthShortName(language, yearView.year, month)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
