import { weekdayOf } from "@/domain/dates";
import type { DayDate, MonthCell } from "@/domain/merge";
import { es } from "@/i18n/es";
import { cn } from "@/lib/utils";
import type { BackgroundId } from "@/state/backgrounds";

import { describeCell } from "./describe-cell";
import { DATE_ICONS, HOLIDAY_ICONS } from "./icons";

interface DayCellProps {
  cell: MonthCell;
  background: BackgroundId;
}

export function hasCelebration(cell: MonthCell): boolean {
  return cell.dates.some(
    (date) => date.type === "birthday" || date.type === "anniversary",
  );
}

export function backgroundStyle(background: BackgroundId, veiled: boolean) {
  if (!veiled || background === "plain") return undefined;
  return {
    backgroundImage: `linear-gradient(var(--calendar-veil), var(--calendar-veil)), url(/backgrounds/${background}.svg)`,
    backgroundSize: "auto, 96px",
  };
}

const RANGE_CLASSES: Record<DayDate["position"], string> = {
  single: "",
  start: "-mr-1 rounded-r-none @lg:-mr-1.5",
  middle: "-mx-1 rounded-none @lg:-mx-1.5",
  end: "-ml-1 rounded-l-none @lg:-ml-1.5",
};

function DateDot({ date }: { date: DayDate }) {
  return (
    <span
      className={cn(
        "size-2 shrink-0 bg-calendar-primary",
        date.type === "birthday" && "rounded-full",
        date.type === "anniversary" && "rotate-45 rounded-[1px]",
        date.type === "special" &&
          "rounded-full border-2 border-calendar-primary bg-transparent",
      )}
    />
  );
}

export function DayCell({ cell, background }: DayCellProps) {
  if (!cell.inMonth) {
    return (
      <td className="border border-border p-1 align-top text-xs text-muted-foreground @lg:p-1.5">
        <span aria-hidden="true">{cell.day}</span>
      </td>
    );
  }

  const weekday = weekdayOf(cell.year, cell.month, cell.day);
  const isWeekend = weekday === 0 || weekday === 6;
  const veiled = hasCelebration(cell) && background !== "plain";
  const isHoliday = cell.holidays.length > 0;

  return (
    <td
      className={cn(
        "border border-border p-1 align-top @lg:p-1.5",
        isWeekend && "bg-calendar-secondary text-calendar-secondary-foreground",
        veiled && "text-foreground",
      )}
      style={backgroundStyle(background, veiled)}
    >
      <span className="sr-only" lang="es">
        {describeCell(cell)}
      </span>
      <div aria-hidden="true" className="flex h-full flex-col gap-1">
        <span
          className={cn(
            "inline-flex min-w-6 items-center justify-center self-start rounded-full px-1 text-sm leading-6 font-semibold",
            isHoliday && "bg-calendar-accent text-calendar-accent-foreground",
          )}
        >
          {cell.day}
        </span>

        <div className="flex flex-wrap gap-1 @lg:hidden">
          {cell.holidays.map((holiday) => (
            <span
              key={`h-${holiday.name}`}
              className="size-2 shrink-0 rounded-full bg-calendar-accent"
            />
          ))}
          {cell.dates.map((date) => (
            <DateDot key={date.id} date={date} />
          ))}
        </div>

        <ul className="hidden flex-col gap-0.5 @lg:flex">
          {cell.holidays.map((holiday) => {
            const Icon = HOLIDAY_ICONS[holiday.type];
            return (
              <li
                key={`${holiday.name}-${holiday.type}`}
                title={es.holidayTypes[holiday.type]}
                className="flex items-start gap-1 text-xs leading-tight font-semibold"
              >
                <Icon className="mt-px size-3 shrink-0 text-calendar-accent" />
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {holiday.name}
                </span>
              </li>
            );
          })}
          {cell.dates.map((date) => {
            const Icon = DATE_ICONS[date.type];
            const isRange = date.position !== "single";
            return (
              <li
                key={date.id}
                title={es.dateTypes[date.type]}
                className={cn(
                  "flex items-start gap-1 rounded-sm px-1 py-0.5 text-xs leading-tight",
                  isRange
                    ? "bg-calendar-primary text-calendar-primary-foreground"
                    : "",
                  RANGE_CLASSES[date.position],
                )}
              >
                <Icon
                  className={cn(
                    "mt-px size-3 shrink-0",
                    !isRange && "text-calendar-primary",
                  )}
                />
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {date.name}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </td>
  );
}
