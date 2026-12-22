import { memo, useEffect, useRef, type KeyboardEvent } from "react";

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

const PREVIOUS_KEYS = new Set(["ArrowUp", "ArrowLeft"]);
const NEXT_KEYS = new Set(["ArrowDown", "ArrowRight"]);

/**
 * Slideshow-style month navigator: a vertical rail on the left (md and up) or a
 * horizontal strip on top (below md). Thumbnails are decorative; each button is
 * named by its month. One tab stop (the current month); arrow keys, Home and
 * End move the focus between months, Enter or Space jumps to the focused one.
 */
function MonthNavigator({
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

  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>) => {
    const list = event.currentTarget.closest("ul");
    if (!list) return;
    const buttons = Array.from(
      list.querySelectorAll<HTMLButtonElement>("button"),
    );
    const index = buttons.indexOf(event.currentTarget);
    if (index === -1) return;
    let next: number | null = null;
    if (PREVIOUS_KEYS.has(event.key)) next = Math.max(0, index - 1);
    else if (NEXT_KEYS.has(event.key))
      next = Math.min(buttons.length - 1, index + 1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = buttons.length - 1;
    if (next === null) return;
    event.preventDefault();
    buttons[next]?.focus({ preventScroll: true });
  };

  return (
    <nav
      ref={navRef}
      aria-label={es.calendar.monthsNav}
      className="relative shrink-0 [scrollbar-width:thin] overflow-x-auto border-b border-surround-border px-2 py-1.5 md:w-32 md:overflow-x-hidden md:overflow-y-auto md:border-b-0 md:px-3 md:py-3"
    >
      <ul className="flex gap-1.5 md:flex-col md:gap-2.5">
        {yearView.months.map(({ month, weeks }) => {
          const isCurrent = month === currentMonth;
          return (
            <li key={month} className="shrink-0 md:w-full">
              <button
                type="button"
                onClick={() => onSelect(month)}
                onKeyDown={moveFocus}
                aria-current={isCurrent ? "true" : undefined}
                tabIndex={isCurrent ? 0 : -1}
                className={cn(
                  "group/month flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl px-2 py-1 text-xs font-semibold text-surround-muted transition-[background-color,color,box-shadow] duration-150 ease-out outline-none hover:bg-surround-raised hover:text-surround-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:flex-col md:gap-1.5 md:p-1.5",
                  isCurrent &&
                    "bg-surround-raised text-primary ring-2 ring-primary hover:text-primary",
                )}
              >
                <span className="block w-8 shrink-0 md:w-full">
                  <MonthThumbnail weeks={weeks} />
                </span>
                <span className="sr-only">
                  {monthName(language, yearView.year, month)}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "rounded-full leading-5",
                    isCurrent
                      ? "bg-primary px-2.5 text-primary-foreground"
                      : "px-1",
                  )}
                >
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

/** Memoized: re-renders only when its props change (see withStableParts). */
const MemoMonthNavigator = memo(MonthNavigator);
export { MemoMonthNavigator as MonthNavigator };
