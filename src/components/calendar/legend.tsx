import type { OwnerKind } from "@/data/contract";
import type { HolidayOrigin } from "@/data/holidays/holidays-source";
import type { ShowFlags } from "@/domain/merge";
import { formatDataDate } from "@/i18n/calendar-intl";
import { es, format } from "@/i18n/es";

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
  const hasBirthdays = ownerKind !== "work";
  const holidayTypes = ["fixed", "movable", "bridge"] as const;
  const dateTypes = hasBirthdays
    ? (["birthday", "anniversary"] as const)
    : ([] as const);

  return (
    <footer
      aria-label={es.legend.title}
      className="shrink-0 border-t border-border bg-card px-3 py-2 text-xs text-muted-foreground md:px-5"
    >
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-foreground">
        {show.holidays
          ? holidayTypes.map((type) => {
              const Icon = HOLIDAY_ICONS[type];
              return (
                <li key={type} className="flex items-center gap-1">
                  <Icon
                    aria-hidden="true"
                    className="size-3.5 text-calendar-accent"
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
                <li key={type} className="flex items-center gap-1">
                  <Icon
                    aria-hidden="true"
                    className="size-3.5 text-calendar-primary"
                  />
                  {es.dateTypes[type]}
                </li>
              );
            })
          : null}
        {show.special ? (
          <li className="flex items-center gap-1">
            <DATE_ICONS.special
              aria-hidden="true"
              className="size-3.5 text-calendar-primary"
            />
            {es.dateTypes.special}
          </li>
        ) : null}
      </ul>
      <ul className="mt-1 flex flex-col gap-0.5">
        {!show.holidays ? <li>{es.legend.holidaysOff}</li> : null}
        {!show.birthdays && hasBirthdays ? (
          <li>{es.legend.birthdaysOff}</li>
        ) : null}
        {!hasBirthdays ? <li>{es.legend.noBirthdays}</li> : null}
        {!show.special ? <li>{es.legend.specialOff}</li> : null}
        {show.holidays ? <li>{sourceLine(dataDate, origin)}</li> : null}
      </ul>
    </footer>
  );
}
