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
    // Horizontal strip (below md): center the current chip with scrollLeft.
    if (nav.scrollWidth > nav.clientWidth + 1) {
      nav.scrollLeft +=
        box.left + box.width / 2 - (navBox.left + navBox.width / 2);
    }
  }, [currentMonth]);

  return (
    <nav
      ref={navRef}
      aria-label={es.calendar.monthsNav}
      className="relative shrink-0 [scrollbar-width:thin] overflow-x-auto border-b border-border bg-muted/40 p-1.5 md:w-32 md:overflow-x-hidden md:overflow-y-auto md:border-r md:border-b-0 md:p-2"
    >
      <ul className="flex gap-1.5 md:flex-col md:gap-2">
        {yearView.months.map(({ month, weeks }) => {
          const isCurrent = month === currentMonth;
          return (
            <li key={month} className="shrink-0 md:w-full">
              <button
                type="button"
                onClick={() => onSelect(month)}
                aria-current={isCurrent ? "true" : undefined}
                className={cn(
                  "flex w-full items-center gap-1.5 rounded-md border-2 border-transparent px-1.5 py-0.5 text-xs font-medium outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:flex-col md:gap-1 md:p-1",
                  isCurrent && "border-primary bg-card",
                )}
              >
                <span className="block w-7 shrink-0 md:w-full">
                  <MonthThumbnail weeks={weeks} />
                </span>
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
