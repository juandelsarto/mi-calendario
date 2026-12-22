import { memo, type CSSProperties } from "react";

import type { WeekStart } from "@/domain/grid";
import type { DayDate, MonthCell } from "@/domain/merge";
import { cellLook, isSplitLayout } from "@/domain/month-style";
import { showsRangeLabel, sortedByLane } from "@/domain/range-label";
import { es } from "@/i18n/es";
import { cn } from "@/lib/utils";
import type { BackgroundId } from "@/state/backgrounds";

import { describeCell } from "./describe-cell";
import { DATE_ICONS, HOLIDAY_ICONS } from "./icons";

import "@/styles/month.css";

/** "screen" adds the spoken description and the narrow dot mode; "print" is static. */
export type MonthVariant = "screen" | "print";

interface DayCellProps {
  cell: MonthCell;
  background: BackgroundId;
  weekStart: WeekStart;
  variant: MonthVariant;
}

/** Inline fill of a cell: fixed colors and the decorative background image. */
function cellStyle(
  look: ReturnType<typeof cellLook>,
  background: BackgroundId,
): CSSProperties | undefined {
  const style: Record<string, string> = {};
  if (look.fill) style["--mc-fill"] = look.fill;
  if (look.ink) style["--mc-ink"] = look.ink;
  if (background !== "plain") {
    if (look.kind === "birthday") {
      style["--mc-image"] = `url(/backgrounds/${background}.svg)`;
    } else if (look.kind === "anniversary") {
      style["--mc-image"] = "url(/backgrounds/hearts.svg)";
    }
  }
  return Object.keys(style).length > 0 ? (style as CSSProperties) : undefined;
}

function DateDot({ date }: { date: DayDate }) {
  return (
    <span
      className={cn(
        "mc-dot",
        date.type === "anniversary" && "mc-dot-diamond",
        date.type === "special" && "mc-dot-ring",
      )}
    />
  );
}

function DayCell({ cell, background, weekStart, variant }: DayCellProps) {
  const look = cellLook(cell);

  if (look.kind === "outside") {
    return (
      // Explicit role: the grid layout would otherwise drop the cell semantics.
      // eslint-disable-next-line jsx-a11y/no-interactive-element-to-noninteractive-role
      <td role="cell" className="mc" data-kind="outside">
        <span aria-hidden="true" className="mc-day">
          {cell.day}
        </span>
      </td>
    );
  }

  const lanes = sortedByLane(cell.dates);
  const ranges = lanes.filter((date) => date.position !== "single");
  const singles = lanes.filter((date) => date.position === "single");
  const split = isSplitLayout(look.kind) && ranges.length === 0;

  return (
    <td
      // eslint-disable-next-line jsx-a11y/no-interactive-element-to-noninteractive-role
      role="cell"
      className="mc"
      data-kind={look.kind}
      data-holiday={look.holidayType}
      data-split={split ? "" : undefined}
      style={cellStyle(look, background)}
    >
      {variant === "screen" ? (
        <span className="sr-only" lang="es">
          {describeCell(cell)}
        </span>
      ) : null}
      <div aria-hidden="true" className="mc-body">
        <span className="mc-day">{cell.day}</span>

        {variant === "screen" ? (
          <span className="mc-dots">
            {cell.holidays.map((holiday) => (
              <span
                key={`h-${holiday.name}`}
                className="mc-dot mc-dot-square"
              />
            ))}
            {cell.dates.map((date) => (
              <DateDot key={date.id} date={date} />
            ))}
          </span>
        ) : null}

        {ranges.length > 0 ? (
          <ul lang="es" className="mc-ranges">
            {ranges.map((date) => {
              const Icon = DATE_ICONS[date.type];
              const showLabel = showsRangeLabel({
                year: cell.year,
                month: cell.month,
                day: cell.day,
                position: date.position,
                weekStart,
              });
              return (
                <li
                  key={date.id}
                  title={`${date.name} (${es.dateTypes[date.type]})`}
                  className="mc-range"
                  data-position={date.position}
                >
                  {showLabel ? (
                    <span className="mc-text">
                      <Icon className="mc-icon" />
                      {date.name}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}

        {cell.holidays.length + singles.length > 0 ? (
          <ul lang="es" className="mc-notes">
            {cell.holidays.map((holiday) => {
              const Icon = HOLIDAY_ICONS[holiday.type];
              return (
                <li
                  key={`${holiday.name}-${holiday.type}`}
                  title={`${holiday.name} (${es.holidayTypes[holiday.type]})`}
                  className="mc-note mc-note-holiday"
                >
                  <span className="mc-text">
                    <Icon className="mc-icon" />
                    {holiday.name}
                  </span>
                </li>
              );
            })}
            {singles.map((date) => {
              const Icon = DATE_ICONS[date.type];
              return (
                <li
                  key={date.id}
                  title={`${date.name} (${es.dateTypes[date.type]})`}
                  className="mc-note"
                  data-type={date.type}
                >
                  <span className="mc-text">
                    <Icon className="mc-icon" />
                    {date.name}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </td>
  );
}

/** Memoized: re-renders only when its props change (see withStableParts). */
const MemoDayCell = memo(DayCell);
export { MemoDayCell as DayCell };
