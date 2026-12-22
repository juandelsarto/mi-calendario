import { Button } from "@/components/ui/button";
import type { HolidaysState } from "@/data/holidays/holidays-source";
import { formatDataDay } from "@/i18n/calendar-intl";
import { es, format } from "@/i18n/es";

interface HolidayNoticeProps {
  state: HolidaysState;
  enabled: boolean;
  onRetry: () => void;
}

/**
 * Status region for the holiday data. Always rendered so screen readers pick
 * up changes; never blocks the calendar.
 */
export function HolidayNotice({ state, enabled, onRetry }: HolidayNoticeProps) {
  let message: string | null = null;
  let canRetry = false;

  if (enabled) {
    if (state.status === "revalidating") {
      message = es.holidayNotice.revalidating;
    } else if (state.status === "stale-error") {
      message = format(es.holidayNotice.staleError, {
        date: state.dataDate ? formatDataDay(state.dataDate) : "",
      });
      canRetry = true;
    } else if (state.status === "missing-error") {
      message = format(
        state.errorKind === "not-found"
          ? es.holidayNotice.missingYear
          : es.holidayNotice.missingError,
        { year: state.year },
      );
      canRetry = true;
    } else if (state.origin === null) {
      message = format(es.holidayNotice.missingYear, { year: state.year });
      canRetry = true;
    }
  }

  return (
    <div role="status" className="shrink-0 bg-background px-3 md:px-6">
      {message ? (
        <p className="flex flex-wrap items-center gap-2 py-1.5 text-sm text-muted-foreground">
          <span>{message}</span>
          {canRetry ? (
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              {es.holidayNotice.retry}
            </Button>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
