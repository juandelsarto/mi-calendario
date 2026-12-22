import { useDeferredValue, useEffect, useMemo, useState } from "react";

import { CalendarView } from "@/components/calendar/calendar-view";
import { HolidayNotice } from "@/components/calendar/holiday-notice";
import { Legend } from "@/components/calendar/legend";
import { PrintYear } from "@/components/calendar/print-year";
import { CustomizeSheet } from "@/components/customize/customize-sheet";
import { Header } from "@/components/header";
import { PrintBanner } from "@/components/print-banner";
import { Showcase } from "@/components/showcase";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { FamilyDate, Owner } from "@/data/contract";
import { useDataSource } from "@/data/data-source-provider";
import { useHolidays } from "@/data/holidays/use-holidays";
import { useEmbed } from "@/embed/embed-context";
import { es } from "@/i18n/es";
import {
  colorStyleVars,
  resolveColors,
  surroundStyleVars,
} from "@/state/calendar-colors";
import { buildShareUrl } from "@/state/share-link";
import { getBrowserStorage } from "@/state/storage";
import { usePreferences } from "@/state/use-preferences";

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = [CURRENT_YEAR, CURRENT_YEAR + 1] as const;

interface LoadedDates {
  ownerId: string;
  dates: FamilyDate[];
}

function CalendarApp({ owners }: { owners: readonly Owner[] }) {
  const dataSource = useDataSource();
  const { isCompact } = useEmbed();
  const ownerIds = useMemo(() => owners.map((owner) => owner.id), [owners]);
  const {
    activeOwner,
    prefs,
    printRequested,
    setActiveOwner,
    updatePrefs,
    reset,
  } = usePreferences(ownerIds, { currentYear: CURRENT_YEAR });
  // The calendar follows the preferences at low priority: controls that fire
  // continuously (the native color picker while dragging) stay responsive, and
  // a newer value interrupts a calendar render that is still in progress.
  const view = useDeferredValue(prefs);
  const [loaded, setLoaded] = useState<LoadedDates | null>(null);
  const [storageAvailable] = useState(() => getBrowserStorage() !== null);
  const holidays = useHolidays(view.year);

  useEffect(() => {
    let cancelled = false;
    void dataSource.datesFor(activeOwner).then((dates) => {
      if (!cancelled) setLoaded({ ownerId: activeOwner, dates });
    });
    return () => {
      cancelled = true;
    };
  }, [dataSource, activeOwner]);

  const owner = owners.find((candidate) => candidate.id === activeOwner);
  const ownerName = owner?.name ?? "";
  const ownerKind = owner?.kind ?? "family";
  const datesReady = loaded?.ownerId === activeOwner;
  const dates = useMemo(
    () => (datesReady ? (loaded?.dates ?? []) : []),
    [datesReady, loaded],
  );
  const { primary, secondary, accent } = resolveColors(view);
  const colorVars = useMemo(
    () => colorStyleVars({ primary, secondary, accent }),
    [primary, secondary, accent],
  );
  // The chrome around the paper follows the same deferred palette.
  const screenVars = useMemo(
    () => ({ ...colorVars, ...surroundStyleVars({ primary, accent }) }),
    [colorVars, primary, accent],
  );
  const todayMonth = new Date().getMonth() + 1;
  const initialMonth = view.year === CURRENT_YEAR ? todayMonth : 1;
  const shared = { activeOwner, prefs };

  if (isCompact) {
    return (
      <div style={colorVars} lang="es-AR">
        <Showcase
          year={CURRENT_YEAR}
          month={todayMonth}
          language={prefs.language}
          weekStart={prefs.weekStart}
          dates={dates}
          holidays={holidays.holidays}
          show={prefs.show}
          openHref={buildShareUrl(window.location.href, shared)}
        />
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div
        className="surround flex h-dvh flex-col"
        style={screenVars}
        data-screen-only
      >
        {printRequested ? <PrintBanner onPrint={() => window.print()} /> : null}
        <Header
          owners={owners}
          activeOwner={activeOwner}
          onOwnerChange={setActiveOwner}
          years={YEARS}
          year={prefs.year}
          onYearChange={(year) => updatePrefs({ year })}
          onPrint={() => window.print()}
          printHref={buildShareUrl(window.location.href, shared, {
            print: true,
          })}
          customize={
            <CustomizeSheet
              prefs={prefs}
              ownerKind={ownerKind}
              onChange={updatePrefs}
              onReset={reset}
            />
          }
        />
        {storageAvailable ? null : (
          <p
            role="status"
            className="shrink-0 border-b border-surround-border bg-surround-raised px-3 py-1.5 text-sm text-surround-foreground md:px-5"
          >
            {es.storage.unavailable}
          </p>
        )}
        <main className="flex min-h-0 flex-1 flex-col">
          <HolidayNotice
            state={holidays}
            enabled={view.show.holidays}
            onRetry={holidays.retry}
          />
          <CalendarView
            year={view.year}
            initialMonth={initialMonth}
            language={view.language}
            weekStart={view.weekStart}
            background={view.background}
            dates={dates}
            datesReady={datesReady}
            holidays={holidays.holidays}
            show={view.show}
            ownerName={ownerName}
          />
        </main>
        <Legend
          show={view.show}
          ownerKind={ownerKind}
          dataDate={holidays.dataDate}
          origin={holidays.origin}
        />
      </div>
      <PrintYear
        year={view.year}
        language={view.language}
        weekStart={view.weekStart}
        background={view.background}
        format={view.format}
        dates={dates}
        holidays={holidays.holidays}
        show={view.show}
        style={colorVars}
      />
    </TooltipProvider>
  );
}

export function App() {
  const dataSource = useDataSource();
  const [owners, setOwners] = useState<Owner[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    dataSource.listOwners().then(
      (list) => {
        if (!cancelled) setOwners(list);
      },
      () => {
        if (!cancelled) setFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [dataSource]);

  if (owners) return <CalendarApp owners={owners} />;
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold text-primary">{es.app.title}</h1>
      <p role="status" className="mt-2 text-muted-foreground">
        {failed ? es.app.loadError : es.app.loading}
      </p>
    </main>
  );
}
