import { ChevronDown, ChevronUp } from "lucide-react";
import { useId, useState } from "react";

import type { OwnerKind } from "@/data/contract";
import type { HolidayOrigin } from "@/data/holidays/holidays-source";
import type { ShowFlags } from "@/domain/merge";
import { HOLIDAY_FILLS } from "@/domain/month-style";
import { formatDataDate } from "@/i18n/calendar-intl";
import { es, format } from "@/i18n/es";
import { cn } from "@/lib/utils";

import { DATE_ICONS, HOLIDAY_ICONS } from "./icons";

interface LegendProps {
  show: ShowFlags;
  ownerKind: OwnerKind;
  dataDate: string | null;
  origin: HolidayOrigin | null;
}

function sourceLine(
  dataDate: string | null,
  origin: HolidayOrigin | null,
): string {
  if (!dataDate) return es.legend.sourceNone;
  const date = formatDataDate(dataDate);
  return origin === "network"
    ? format(es.legend.sourceFresh, { date })
    : format(es.legend.sourceSnapshot, { date });
}

export function Legend({ show, ownerKind, dataDate, origin }: LegendProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const hasBirthdays = ownerKind !== "work";
  const holidayTypes = ["fixed", "movable", "bridge"] as const;
  const dateTypes = hasBirthdays
    ? (["birthday", "anniversary"] as const)
    : ([] as const);

  return (
    <footer
      aria-label={es.legend.title}
      className="relative shrink-0 border-t border-surround-border bg-surround-raised px-3 py-0.5 text-xs text-surround-muted md:px-6 md:py-2.5"
    >
      {/* Below md the references collapse behind a disclosure to leave room for the calendar. */}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
        className="flex min-h-9 w-full cursor-pointer items-center gap-1 rounded-md text-left font-semibold text-surround-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
      >
        {es.legend.title}
        {open ? (
          <ChevronDown aria-hidden="true" className="size-4" />
        ) : (
          <ChevronUp aria-hidden="true" className="size-4" />
        )}
      </button>
      <div
        id={panelId}
        className={cn(
          open ? "block" : "hidden",
          "max-md:absolute max-md:inset-x-0 max-md:bottom-full max-md:border-t max-md:border-surround-border max-md:bg-surround-raised max-md:px-3 max-md:py-2.5 max-md:shadow-raised md:flex md:flex-wrap md:items-center md:gap-x-6 md:gap-y-1",
        )}
      >
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem] text-surround-foreground">
          {show.holidays
            ? holidayTypes.map((type) => {
                const Icon = HOLIDAY_ICONS[type];
                // Each holiday kind in its grid fill: light tones that read on the dark surround.
                return (
                  <li key={type} className="flex items-center gap-1.5">
                    <Icon
                      aria-hidden="true"
                      className="size-3.5"
                      style={{ color: HOLIDAY_FILLS[type] }}
                    />
                    {es.holidayTypes[type]}
                  </li>
                );
              })
            : null}
          {show.birthdays
            ? dateTypes.map((type) => {
                const Icon = DATE_ICONS[type];
                return (
                  <li key={type} className="flex items-center gap-1.5">
                    <Icon
                      aria-hidden="true"
                      className="size-3.5 text-surround-mark"
                    />
                    {es.dateTypes[type]}
                  </li>
                );
              })
            : null}
          {show.special ? (
            <li className="flex items-center gap-1.5">
              <DATE_ICONS.special
                aria-hidden="true"
                className="size-3.5 text-surround-mark"
              />
              {es.dateTypes.special}
            </li>
          ) : null}
        </ul>
        <ul className="mt-1 flex flex-col gap-0.5 md:mt-0 md:ml-auto md:text-right">
          {!show.holidays ? <li>{es.legend.holidaysOff}</li> : null}
          {!show.birthdays && hasBirthdays ? (
            <li>{es.legend.birthdaysOff}</li>
          ) : null}
          {!hasBirthdays ? <li>{es.legend.noBirthdays}</li> : null}
          {!show.special ? <li>{es.legend.specialOff}</li> : null}
          {show.holidays ? <li>{sourceLine(dataDate, origin)}</li> : null}
        </ul>
      </div>
    </footer>
  );
}
