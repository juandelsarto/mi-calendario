import {
  holidayListSchema,
  mergeSnapshotWithFresh,
  parseApiResponse,
  snapshotSchema,
  type Holiday,
  type HolidaySnapshot,
} from "@/domain/holidays";

import bundledSnapshot from "./snapshot.json";

export type HolidayStatus =
  "idle" | "revalidating" | "fresh" | "stale-error" | "missing-error";

export type HolidayOrigin = "snapshot" | "cache" | "network";

export type HolidayErrorKind =
  "timeout" | "http" | "not-found" | "invalid" | "network";

export interface HolidaysState {
  year: number;
  holidays: Holiday[];
  status: HolidayStatus;
  /** Where `holidays` come from; null when there is no data at all. */
  origin: HolidayOrigin | null;
  /** ISO date-time of the data shown; null when there is no data. */
  dataDate: string | null;
  errorKind: HolidayErrorKind | null;
}

export interface GetHolidaysOptions {
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
  now?: () => Date;
  /** Defaults to the bundled snapshot. */
  snapshot?: HolidaySnapshot;
  /** Defaults to window.localStorage; null disables the cache. */
  storage?: Pick<Storage, "getItem" | "setItem"> | null;
  timeoutMs?: number;
}

export const HOLIDAYS_API_URL = "https://api.argentinadatos.com/v1/feriados";
export const HOLIDAYS_TIMEOUT_MS = 5000;
export const holidaysCacheKey = (year: number) =>
  `my-calendar:holidays:${year}`;

class HolidaysFetchError extends Error {
  constructor(readonly kind: HolidayErrorKind) {
    super(`Holidays request failed: ${kind}`);
  }
}

function resolveStorage(
  option: GetHolidaysOptions["storage"],
): Pick<Storage, "getItem" | "setItem"> | null {
  if (option !== undefined) return option;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function resolveSnapshot(option?: HolidaySnapshot): HolidaySnapshot {
  return option ?? snapshotSchema.parse(bundledSnapshot);
}

interface CacheEntry {
  fetchedAt: string;
  holidays: Holiday[];
}

function readCache(
  year: number,
  storage: Pick<Storage, "getItem"> | null,
): CacheEntry | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(holidaysCacheKey(year));
    if (!raw) return null;
    const value = JSON.parse(raw) as {
      fetchedAt?: unknown;
      holidays?: unknown;
    };
    const holidays = holidayListSchema.parse(value.holidays);
    if (typeof value.fetchedAt !== "string") return null;
    if (Number.isNaN(Date.parse(value.fetchedAt))) return null;
    return { fetchedAt: value.fetchedAt, holidays };
  } catch {
    return null;
  }
}

function writeCache(
  year: number,
  entry: CacheEntry,
  storage: Pick<Storage, "setItem"> | null,
): void {
  if (!storage) return;
  try {
    storage.setItem(holidaysCacheKey(year), JSON.stringify(entry));
  } catch {
    // Storage may be full, blocked or unavailable: the cache is optional.
  }
}

/** Synchronous state from the snapshot or a newer cache. Starts no request. */
export function getInitialHolidays(
  year: number,
  options: GetHolidaysOptions = {},
): HolidaysState {
  const snapshot = resolveSnapshot(options.snapshot);
  const snapshotHolidays = snapshot.years[String(year)];
  const cache = readCache(year, resolveStorage(options.storage));

  const cacheIsNewer =
    cache !== null &&
    (snapshotHolidays === undefined ||
      Date.parse(cache.fetchedAt) > Date.parse(snapshot.generatedAt));

  if (cache && cacheIsNewer) {
    return {
      year,
      holidays: cache.holidays,
      status: "idle",
      origin: "cache",
      dataDate: cache.fetchedAt,
      errorKind: null,
    };
  }
  if (snapshotHolidays) {
    return {
      year,
      holidays: snapshotHolidays,
      status: "idle",
      origin: "snapshot",
      dataDate: snapshot.generatedAt,
      errorKind: null,
    };
  }
  return {
    year,
    holidays: [],
    status: "idle",
    origin: null,
    dataDate: null,
    errorKind: null,
  };
}

const inFlight = new Map<number, Promise<Holiday[]>>();

async function requestYear(
  year: number,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<Holiday[]> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    const response = await fetchImpl(`${HOLIDAYS_API_URL}/${year}`, {
      signal: controller.signal,
    });
    if (response.status === 404) throw new HolidaysFetchError("not-found");
    if (!response.ok) throw new HolidaysFetchError("http");
    let json: unknown;
    try {
      json = await response.json();
    } catch {
      throw new HolidaysFetchError("invalid");
    }
    try {
      return parseApiResponse(json, year);
    } catch {
      throw new HolidaysFetchError("invalid");
    }
  } catch (error) {
    if (error instanceof HolidaysFetchError) throw error;
    throw new HolidaysFetchError(timedOut ? "timeout" : "network");
  } finally {
    clearTimeout(timer);
  }
}

/** One request per year at a time; later callers share the pending one. */
function fetchDeduplicated(
  year: number,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<Holiday[]> {
  const pending = inFlight.get(year);
  if (pending) return pending;
  const request = requestYear(year, fetchImpl, timeoutMs).finally(() => {
    inFlight.delete(year);
  });
  inFlight.set(year, request);
  return request;
}

/**
 * Revalidates against the API. Never rejects: failures become a
 * `stale-error` (there was data to show) or `missing-error` state.
 * If `options.signal` aborts, resolves with the initial state unchanged.
 */
export async function revalidateHolidays(
  year: number,
  options: GetHolidaysOptions = {},
): Promise<HolidaysState> {
  const initial = getInitialHolidays(year, options);
  const {
    signal,
    fetchImpl = fetch,
    timeoutMs = HOLIDAYS_TIMEOUT_MS,
  } = options;
  const now = options.now ?? (() => new Date());
  if (signal?.aborted) return { ...initial, status: "idle" };

  const aborted = new Promise<null>((resolve) => {
    signal?.addEventListener("abort", () => resolve(null), { once: true });
  });

  try {
    const fresh = await Promise.race([
      fetchDeduplicated(year, fetchImpl, timeoutMs),
      aborted,
    ]);
    if (fresh === null) return { ...initial, status: "idle" };

    const holidays = mergeSnapshotWithFresh(initial.holidays, fresh);
    const fetchedAt = now().toISOString();
    if (fresh.length > 0) {
      writeCache(
        year,
        { fetchedAt, holidays },
        resolveStorage(options.storage),
      );
    }
    return {
      year,
      holidays,
      status: "fresh",
      origin: fresh.length > 0 ? "network" : initial.origin,
      dataDate: fresh.length > 0 ? fetchedAt : initial.dataDate,
      errorKind: null,
    };
  } catch (error) {
    const errorKind =
      error instanceof HolidaysFetchError ? error.kind : "network";
    return {
      ...initial,
      status: initial.origin === null ? "missing-error" : "stale-error",
      errorKind,
    };
  }
}

/**
 * Returns the snapshot (or a newer cache) immediately in `initial` and
 * revalidates in the background; `settled` resolves with the final state.
 */
export function getHolidays(
  year: number,
  options: GetHolidaysOptions = {},
): { initial: HolidaysState; settled: Promise<HolidaysState> } {
  const initial = {
    ...getInitialHolidays(year, options),
    status: "revalidating" as const,
  };
  return { initial, settled: revalidateHolidays(year, options) };
}
