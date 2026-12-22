import { memo } from "react";

import type { MonthView } from "@/domain/merge";
import { cn } from "@/lib/utils";

interface MonthThumbnailProps {
  weeks: MonthView;
}

/** Tiny decorative preview of a month: one small square per day, dots for holidays and dates. */
function MonthThumbnail({ weeks }: MonthThumbnailProps) {
  return (
    <span
      aria-hidden="true"
      className="grid w-full grid-cols-7 gap-px rounded-md border border-border bg-card p-0.5 md:p-1"
    >
      {weeks.flat().map((cell) => {
        const isHoliday = cell.holidays.length > 0;
        const hasDate = cell.dates.length > 0;
        return (
          <span
            key={`${cell.month}-${cell.day}`}
            className={cn(
              "flex aspect-square items-center justify-center rounded-[1px]",
              cell.inMonth ? "bg-calendar-secondary" : "bg-transparent",
            )}
          >
            {isHoliday ? (
              <span className="size-1 rounded-full bg-calendar-accent md:size-1.5" />
            ) : hasDate ? (
              <span className="size-1 rounded-full bg-calendar-primary md:size-1.5" />
            ) : null}
          </span>
        );
      })}
    </span>
  );
}

/** Memoized: re-renders only when its props change (see withStableParts). */
const MemoMonthThumbnail = memo(MonthThumbnail);
export { MemoMonthThumbnail as MonthThumbnail };
