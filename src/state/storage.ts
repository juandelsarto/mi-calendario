import {
  normalizeState,
  type AppState,
  type NormalizeContext,
} from "./preferences";

export const STORAGE_KEY = "my-calendar:state";
export const DEFAULT_SAVE_DELAY_MS = 300;

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Returns localStorage, or null when it is missing or access throws (privacy modes, sandboxes). */
export function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Tolerant read: any failure (no storage, corrupt JSON, invalid shape) yields valid defaults. */
export function loadState(
  ctx: NormalizeContext,
  storage: StorageLike | null = getBrowserStorage(),
): AppState {
  let parsed: unknown = null;
  try {
    const text = storage?.getItem(STORAGE_KEY);
    if (text) parsed = JSON.parse(text);
  } catch {
    parsed = null;
  }
  return normalizeState(parsed, ctx);
}

/** Returns false (never throws) when the write fails, e.g. full storage or Safari private mode. */
export function saveState(
  state: AppState,
  storage: StorageLike | null = getBrowserStorage(),
): boolean {
  try {
    if (!storage) return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearState(
  storage: StorageLike | null = getBrowserStorage(),
): boolean {
  try {
    if (!storage) return false;
    storage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export interface DebouncedSaver {
  save(state: AppState): void;
  /** Writes the pending state right away, if any. */
  flush(): void;
  /** Drops the pending state without writing. */
  cancel(): void;
}

export function createDebouncedSaver(
  delayMs: number = DEFAULT_SAVE_DELAY_MS,
  storage?: StorageLike | null,
): DebouncedSaver {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: AppState | undefined;

  const write = () => {
    timer = undefined;
    if (!pending) return;
    const state = pending;
    pending = undefined;
    saveState(state, storage === undefined ? getBrowserStorage() : storage);
  };

  return {
    save(state) {
      pending = state;
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(write, delayMs);
    },
    flush() {
      if (timer !== undefined) clearTimeout(timer);
      write();
    },
    cancel() {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      pending = undefined;
    },
  };
}
