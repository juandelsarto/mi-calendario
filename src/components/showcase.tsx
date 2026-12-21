import { ExternalLink } from "lucide-react";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import type { FamilyDate } from "@/data/contract";
import type { WeekStart } from "@/domain/grid";
import type { Holiday } from "@/domain/holidays";
import { buildMonthView, type ShowFlags } from "@/domain/merge";
import { es } from "@/i18n/es";
import type { BackgroundId } from "@/state/backgrounds";
import type { Language } from "@/state/preferences";

import { Month } from "./calendar/month";

interface ShowcaseProps {
  year: number;
  month: number;
  language: Language;
  weekStart: WeekStart;
  background: BackgroundId;
  dates: readonly FamilyDate[];
  holidays: readonly Holiday[];
  show: ShowFlags;
  ownerName: string;
  /** Where "Abrir la demo" leads (the same app, absolute URL with the state in the hash). */
  openHref: string;
}

/** Read-only current month for very short frames (embedded previews). */
export function Showcase({
  year,
  month,
  language,
  weekStart,
  background,
  dates,
  holidays,
  show,
  ownerName,
  openHref,
}: ShowcaseProps) {
  const weeks = useMemo(
    () => buildMonthView({ year, month, weekStart, dates, holidays, show }),
    [year, month, weekStart, dates, holidays, show],
  );
  return (
    <div className="@container flex h-dvh flex-col gap-2 overflow-hidden bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-primary">
          {es.showcase.title}
        </span>
        <Button asChild size="sm">
          <a href={openHref} target="_blank" rel="noopener noreferrer">
            {es.showcase.open}
            <ExternalLink aria-hidden="true" />
          </a>
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        <Month
          year={year}
          month={month}
          weeks={weeks}
          language={language}
          weekStart={weekStart}
          background={background}
          ownerName={ownerName}
          datesReady
        />
      </div>
    </div>
  );
}
