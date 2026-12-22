import { useCallback, useEffect, useMemo, useState } from "react";

import { SEED_VERSION } from "@/data/local/seed";

import {
  defaultState,
  normalizeOwnerPrefs,
  prefsFor,
  type AppState,
  type NormalizeContext,
  type OwnerPrefs,
  withStableParts,
} from "./preferences";
import { parseShareHash } from "./share-link";
import {
  clearState,
  createDebouncedSaver,
  loadState,
  type StorageLike,
} from "./storage";

export interface UsePreferencesOptions {
  /** Defaults to the current calendar year. */
  currentYear?: number;
  /** Defaults to window.localStorage. */
  storage?: StorageLike | null;
  /** Defaults to window.location.hash. A valid share link overrides the stored state. */
  hash?: string;
}

export interface PreferencesApi {
  activeOwner: string;
  prefs: OwnerPrefs;
  state: AppState;
  /** The share link asked to open the print flow (`print=1`). */
  printRequested: boolean;
  setActiveOwner(ownerId: string): void;
  updatePrefs(patch: Partial<OwnerPrefs>): void;
  /** Clears the stored state and goes back to the defaults. */
  reset(): void;
}

/**
 * `ownerIds` must be the ids that exist in the data source (render this hook only once they
 * are loaded). Writes to storage are debounced and failures are ignored.
 */
export function usePreferences(
  ownerIds: readonly string[],
  options: UsePreferencesOptions = {},
): PreferencesApi {
  const { storage, hash } = options;
  const currentYear = options.currentYear ?? new Date().getFullYear();
  const ownerKey = ownerIds.join("|");

  const ctx = useMemo<NormalizeContext>(
    () => ({
      currentYear,
      seedVersion: SEED_VERSION,
      ownerIds: ownerKey ? ownerKey.split("|") : [],
    }),
    [currentYear, ownerKey],
  );

  const [initial] = useState(() => {
    let state = loadState(ctx, storage);
    const parsed = parseShareHash(
      hash ?? (typeof window === "undefined" ? "" : window.location.hash),
      ctx,
    );
    if (parsed.shared) {
      state = {
        ...state,
        activeOwner: parsed.shared.activeOwner,
        byOwner: {
          ...state.byOwner,
          [parsed.shared.activeOwner]: parsed.shared.prefs,
        },
      };
    }
    return { state, print: parsed.print };
  });
  const [state, setState] = useState<AppState>(initial.state);
  const [saver] = useState(() => createDebouncedSaver(undefined, storage));

  useEffect(() => {
    saver.save(state);
  }, [saver, state]);

  useEffect(() => {
    const flush = () => saver.flush();
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      saver.flush();
    };
  }, [saver]);

  const setActiveOwner = useCallback(
    (ownerId: string) => {
      if (!ctx.ownerIds.includes(ownerId)) return;
      setState((current) => ({ ...current, activeOwner: ownerId }));
    },
    [ctx],
  );

  const updatePrefs = useCallback(
    (patch: Partial<OwnerPrefs>) => {
      setState((current) => {
        const base = prefsFor(current, current.activeOwner, ctx);
        const next = withStableParts(
          normalizeOwnerPrefs({ ...base, ...patch }, ctx, base),
          base,
        );
        // Same value (e.g. the picker reported the color it already had): no re-render.
        if (next === base) return current;
        return {
          ...current,
          general: { language: next.language, weekStart: next.weekStart },
          byOwner: { ...current.byOwner, [current.activeOwner]: next },
        };
      });
    },
    [ctx],
  );

  const reset = useCallback(() => {
    saver.cancel();
    clearState(storage);
    setState(defaultState(ctx));
  }, [ctx, saver, storage]);

  // Stable between renders: defaults built on the fly would be a new object every time.
  const prefs = useMemo(
    () => prefsFor(state, state.activeOwner, ctx),
    [state, ctx],
  );

  return {
    activeOwner: state.activeOwner,
    prefs,
    state,
    printRequested: initial.print,
    setActiveOwner,
    updatePrefs,
    reset,
  };
}
