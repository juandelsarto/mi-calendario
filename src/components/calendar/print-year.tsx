import { memo, useMemo, type CSSProperties } from "react";

import type { FamilyDate } from "@/data/contract";
import type { WeekStart } from "@/domain/grid";
import type { Holiday } from "@/domain/holidays";
import { buildYearView, type ShowFlags } from "@/domain/merge";
import { buildPageCss } from "@/domain/print-format";
import { localeFor, monthName } from "@/i18n/calendar-intl";
import { es } from "@/i18n/es";
import type { BackgroundId } from "@/state/backgrounds";
import type { Format, Language } from "@/state/preferences";

import { MonthGrid } from "./month";

interface PrintYearProps {
  year: number;
  language: Language;
  weekStart: WeekStart;
  background: BackgroundId;
  format: Format;
  dates: readonly FamilyDate[];
  holidays: readonly Holiday[];
  show: ShowFlags;
  /** Calendar color custom properties (`--calendar-*`). */
  style?: CSSProperties;
}

/**
 * The whole year as a plain print-only tree: one month per page, sized in mm.
 * Hidden on screen (see styles/print.css). It shares the month grid with the
 * screen (variant "print": no spoken text, no dot mode) but not the scroll slides.
 */
function PrintYear({
  year,
  language,
  weekStart,
  background,
  format,
  dates,
  holidays,
  show,
  style,
}: PrintYearProps) {
  const yearView = useMemo(
    () => buildYearView({ year, weekStart, dates, holidays, show }),
    [year, weekStart, dates, holidays, show],
  );

  return (
    <div
      className="print-year"
      lang={localeFor(language)}
      style={style}
      data-format={format}
    >
      <style>{buildPageCss(format)}</style>
      {yearView.months.map(({ month, weeks }) => (
        <section key={month} className="print-page" data-print-page={month}>
          <MonthGrid
            title={`${monthName(language, year, month)} ${year}`}
            weeks={weeks}
            language={language}
            weekStart={weekStart}
            background={background}
            variant="print"
          />
          <p className="print-footer">{es.print.footer}</p>
        </section>
      ))}
    </div>
  );
}

/** Memoized: re-renders only when its props change (see withStableParts). */
const MemoPrintYear = memo(PrintYear);
export { MemoPrintYear as PrintYear };
