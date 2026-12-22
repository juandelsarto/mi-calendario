// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { defaultOwnerPrefs, withStableParts } from "./preferences";
import {
  DEFAULT_SAVE_DELAY_MS,
  STORAGE_KEY,
  type StorageLike,
} from "./storage";
import { usePreferences } from "./use-preferences";

const OWNERS = ["family", "teen", "work"] as const;

function memoryStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

function renderPrefs(storage: StorageLike) {
  return renderHook(() =>
    usePreferences(OWNERS, { currentYear: 2027, storage, hash: "" }),
  );
}

describe("withStableParts", () => {
  const base = defaultOwnerPrefs({ currentYear: 2027 });

  it("returns the previous object when nothing changed", () => {
    const copy = {
      ...base,
      show: { ...base.show },
      colors: { ...base.colors },
    };
    expect(withStableParts(copy, base)).toBe(base);
  });

  it("reuses unchanged nested objects", () => {
    const next = {
      ...base,
      show: { ...base.show },
      colors: { primary: "#123456" },
    };
    const result = withStableParts(next, base);
    expect(result).not.toBe(base);
    expect(result.show).toBe(base.show);
    expect(result.colors).toEqual({ primary: "#123456" });
  });

  it("keeps a changed nested object", () => {
    const next = { ...base, show: { ...base.show, holidays: false } };
    const result = withStableParts(next, base);
    expect(result.show).toEqual({ ...base.show, holidays: false });
    expect(result.show).not.toBe(base.show);
  });
});

describe("usePreferences", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("returns the same prefs object across renders without changes", () => {
    const { result, rerender } = renderPrefs(memoryStorage());
    const first = result.current.prefs;
    rerender();
    expect(result.current.prefs).toBe(first);
  });

  it("keeps `show` stable while only a color changes", () => {
    const { result } = renderPrefs(memoryStorage());
    act(() => result.current.updatePrefs({ colors: { primary: "#111111" } }));
    const show = result.current.prefs.show;
    act(() => result.current.updatePrefs({ colors: { primary: "#222222" } }));
    expect(result.current.prefs.colors.primary).toBe("#222222");
    expect(result.current.prefs.show).toBe(show);
  });

  it("ignores a patch that changes nothing", () => {
    const { result } = renderPrefs(memoryStorage());
    act(() => result.current.updatePrefs({ colors: { primary: "#111111" } }));
    const state = result.current.state;
    act(() => result.current.updatePrefs({ colors: { primary: "#111111" } }));
    expect(result.current.state).toBe(state);
  });

  it("writes a burst of updates to storage once, after the delay", () => {
    const storage = memoryStorage();
    const setItem = vi.spyOn(storage, "setItem");
    const { result } = renderPrefs(storage);
    act(() => vi.advanceTimersByTime(DEFAULT_SAVE_DELAY_MS));
    setItem.mockClear();

    for (let i = 0; i < 20; i += 1) {
      const color = `#0000${String(i).padStart(2, "0")}`;
      act(() => result.current.updatePrefs({ colors: { primary: color } }));
    }
    act(() => vi.advanceTimersByTime(DEFAULT_SAVE_DELAY_MS - 1));
    expect(setItem).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(setItem).toHaveBeenCalledTimes(1);
    expect(storage.data.get(STORAGE_KEY)).toContain("#000019");
  });

  it("flushes the pending write on pagehide and on unmount", () => {
    const storage = memoryStorage();
    const { result, unmount } = renderPrefs(storage);
    act(() => result.current.updatePrefs({ colors: { primary: "#abcdef" } }));
    window.dispatchEvent(new Event("pagehide"));
    expect(storage.data.get(STORAGE_KEY)).toContain("#abcdef");

    act(() => result.current.updatePrefs({ colors: { primary: "#fedcba" } }));
    unmount();
    expect(storage.data.get(STORAGE_KEY)).toContain("#fedcba");
  });
});
