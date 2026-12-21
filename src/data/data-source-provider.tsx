import { createContext, useContext, useMemo, type ReactNode } from "react";

import { createLocalDataSource } from "./local/local-adapter";

import type { CalendarDataSource } from "./contract";

const DataSourceContext = createContext<CalendarDataSource | null>(null);

interface DataSourceProviderProps {
  /** Defaults to the local seed adapter. Tests and a future API adapter pass their own. */
  dataSource?: CalendarDataSource;
  children: ReactNode;
}

export function DataSourceProvider({
  dataSource,
  children,
}: DataSourceProviderProps) {
  const value = useMemo(
    () => dataSource ?? createLocalDataSource(),
    [dataSource],
  );
  return <DataSourceContext value={value}>{children}</DataSourceContext>;
}

export function useDataSource(): CalendarDataSource {
  const value = useContext(DataSourceContext);
  if (!value) {
    throw new Error("useDataSource must be used inside <DataSourceProvider>");
  }
  return value;
}
