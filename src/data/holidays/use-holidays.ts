import { useEffect, useMemo, useState } from "react";

import {
  getInitialHolidays,
  revalidateHolidays,
  type HolidaysState,
} from "./holidays-source";

interface Settled {
  key: string;
  state: HolidaysState;
}

export interface UseHolidaysResult extends HolidaysState {
  retry: () => void;
}

/**
 * Holidays for `year`: paints the snapshot (or newer cache) on the first
 * render, then revalidates in the background. `retry()` repeats the request.
 */
export function useHolidays(year: number): UseHolidaysResult {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled | null>(null);
  const key = `${year}:${attempt}`;

  // Reading the cache is cheap and synchronous; recompute per year/attempt.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initial = useMemo(() => getInitialHolidays(year), [year, attempt]);

  useEffect(() => {
    const controller = new AbortController();
    void revalidateHolidays(year, { signal: controller.signal }).then(
      (state) => {
        if (!controller.signal.aborted) setSettled({ key, state });
      },
    );
    return () => controller.abort();
  }, [year, key]);

  const state: HolidaysState =
    settled?.key === key
      ? settled.state
      : { ...initial, status: "revalidating" };

  return { ...state, retry: () => setAttempt((value) => value + 1) };
}
