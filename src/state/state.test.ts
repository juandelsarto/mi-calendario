import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BACKGROUND_IDS } from "./backgrounds";
import {
  STATE_SCHEMA_VERSION,
  defaultOwnerPrefs,
  defaultState,
  migrate,
  normalizeOwnerPrefs,
  normalizeState,
  ownerPrefsSchema,
  type NormalizeContext,
} from "./preferences";
import { buildShareHash, parseShareHash } from "./share-link";
import {
  STORAGE_KEY,
  clearState,
  createDebouncedSaver,
  loadState,
  saveState,
  type StorageLike,
} from "./storage";

const ctx: NormalizeContext = {
  currentYear: 2027,
  seedVersion: 3,
  ownerIds: ["family", "teen", "work"],
};

function memoryStorage(
  initial?: string,
): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(STORAGE_KEY, initial);
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

const throwingStorage: StorageLike = {
  getItem: () => {
    throw new Error("denied");
  },
  setItem: () => {
    throw new Error("quota");
  },
  removeItem: () => {
    throw new Error("denied");
  },
};

function validStored(overrides: Record<string, unknown> = {}) {
  return {
    schema: 1,
    seed: 3,
    activeOwner: "teen",
    general: { language: "en", weekStart: "sunday" },
    byOwner: {
      teen: {
        ...defaultOwnerPrefs(ctx),
        year: 2030,
        format: "agenda",
        colors: { header: "#aabbcc" },
      },
    },
    ...overrides,
  };
}

describe("normalizeState", () => {
  it("returns defaults for non-objects", () => {
    for (const raw of [null, undefined, 5, "x", [], true]) {
      expect(normalizeState(raw, ctx)).toEqual(defaultState(ctx));
    }
  });

  it("keeps a valid state and fixes an out-of-range year", () => {
    const state = normalizeState(validStored(), ctx);
    expect(state.activeOwner).toBe("teen");
    expect(state.general).toEqual({ language: "en", weekStart: "sunday" });
    expect(state.byOwner.teen?.format).toBe("agenda");
    expect(state.byOwner.teen?.colors).toEqual({ header: "#aabbcc" });
    expect(state.byOwner.teen?.year).toBe(2027); // 2030 is out of range
  });

  it("accepts the current and next year only", () => {
    const year = (value: unknown) =>
      normalizeOwnerPrefs({ year: value }, ctx).year;
    expect(year(2027)).toBe(2027);
    expect(year(2028)).toBe(2028);
    expect(year(2026)).toBe(2027);
    expect(year(2029)).toBe(2027);
    expect(year(2027.5)).toBe(2027);
    expect(year("2028")).toBe(2027);
    expect(year(Number.NaN)).toBe(2027);
  });

  it("repairs invalid field types one by one", () => {
    const prefs = normalizeOwnerPrefs(
      {
        year: 2028,
        weekStart: "friday",
        language: 7,
        format: "medium",
        background: "nope",
        palette: "not-a-palette",
        colors: {
          a: "#abcdef",
          b: "red",
          c: "#abc",
          d: 4,
          "bad key": "#000000",
        },
        show: { holidays: "yes", birthdays: false },
      },
      ctx,
    );
    expect(prefs).toEqual({
      year: 2028,
      weekStart: "monday",
      language: "es",
      format: "a4",
      background: defaultOwnerPrefs(ctx).background,
      palette: defaultOwnerPrefs(ctx).palette,
      colors: { a: "#abcdef" },
      show: { holidays: true, birthdays: false, special: true },
    });
    expect(ownerPrefsSchema.safeParse(prefs).success).toBe(true);
  });

  it("only allows the a4 and agenda formats", () => {
    expect(normalizeOwnerPrefs({ format: "a4" }, ctx).format).toBe("a4");
    expect(normalizeOwnerPrefs({ format: "agenda" }, ctx).format).toBe(
      "agenda",
    );
    expect(normalizeOwnerPrefs({ format: "medium" }, ctx).format).toBe("a4");
  });

  it("drops unknown owner ids and background ids", () => {
    const state = normalizeState(
      validStored({
        activeOwner: "grandma",
        byOwner: {
          ghost: defaultOwnerPrefs(ctx),
          work: { ...defaultOwnerPrefs(ctx), background: "removed" },
        },
      }),
      ctx,
    );
    expect(state.activeOwner).toBe("family");
    expect(Object.keys(state.byOwner)).toEqual(["work"]);
    expect(BACKGROUND_IDS).toContain(state.byOwner.work?.background);
  });

  it("is not fooled by prototype keys", () => {
    const raw = JSON.parse(
      '{"schema":1,"seed":3,"byOwner":{"__proto__":{"year":2028}}}',
    );
    const state = normalizeState(raw, ctx);
    expect(Object.keys(state.byOwner)).toEqual([]);
  });

  it("clears per-owner data on a seed version change but keeps general prefs", () => {
    const state = normalizeState(validStored({ seed: 2 }), ctx);
    expect(state.seed).toBe(3);
    expect(state.activeOwner).toBe("family");
    expect(state.byOwner).toEqual({});
    expect(state.general).toEqual({ language: "en", weekStart: "sunday" });
  });

  it("treats a missing seed version as a change", () => {
    const raw = validStored();
    delete (raw as Record<string, unknown>).seed;
    expect(normalizeState(raw, ctx).byOwner).toEqual({});
  });
});

describe("migrate", () => {
  it("upgrades an untagged (version 0) state", () => {
    const raw = { seed: 3, byOwner: {} };
    expect(migrate(raw)).toEqual({ seed: 3, byOwner: {}, schema: 1 });
    expect(normalizeState(raw, ctx).schema).toBe(STATE_SCHEMA_VERSION);
  });

  it("passes the current version through", () => {
    const raw = validStored();
    expect(migrate(raw)).toBe(raw);
  });

  it("rejects newer, negative or non-numeric versions", () => {
    expect(migrate({ schema: 2 })).toBeNull();
    expect(migrate({ schema: -1 })).toBeNull();
    expect(migrate({ schema: "1" })).toBeNull();
    expect(migrate("text")).toBeNull();
    expect(
      normalizeState({ schema: 99, seed: 3, activeOwner: "work" }, ctx),
    ).toEqual(defaultState(ctx));
  });
});

describe("storage", () => {
  it("falls back to defaults on corrupt JSON", () => {
    for (const text of ["{not json", "", "null", "[1,2]", '"str"']) {
      expect(loadState(ctx, memoryStorage(text))).toEqual(defaultState(ctx));
    }
  });

  it("reads back what it wrote", () => {
    const storage = memoryStorage();
    const state = normalizeState(validStored(), ctx);
    expect(saveState(state, storage)).toBe(true);
    expect(loadState(ctx, storage)).toEqual(state);
  });

  it("survives a localStorage that throws", () => {
    expect(loadState(ctx, throwingStorage)).toEqual(defaultState(ctx));
    expect(saveState(defaultState(ctx), throwingStorage)).toBe(false);
    expect(clearState(throwingStorage)).toBe(false);
  });

  it("survives a missing localStorage", () => {
    expect(loadState(ctx, null)).toEqual(defaultState(ctx));
    expect(saveState(defaultState(ctx), null)).toBe(false);
  });

  it("clears the key", () => {
    const storage = memoryStorage("{}");
    expect(clearState(storage)).toBe(true);
    expect(storage.data.has(STORAGE_KEY)).toBe(false);
  });

  describe("debounced saver", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("writes only the last state after the delay", () => {
      const storage = memoryStorage();
      const setItem = vi.spyOn(storage, "setItem");
      const saver = createDebouncedSaver(300, storage);
      saver.save({ ...defaultState(ctx), activeOwner: "teen" });
      saver.save({ ...defaultState(ctx), activeOwner: "work" });
      vi.advanceTimersByTime(299);
      expect(setItem).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(setItem).toHaveBeenCalledTimes(1);
      expect(loadState(ctx, storage).activeOwner).toBe("work");
    });

    it("flushes and cancels", () => {
      const storage = memoryStorage();
      const saver = createDebouncedSaver(300, storage);
      saver.save({ ...defaultState(ctx), activeOwner: "teen" });
      saver.flush();
      expect(loadState(ctx, storage).activeOwner).toBe("teen");
      saver.save({ ...defaultState(ctx), activeOwner: "work" });
      saver.cancel();
      vi.advanceTimersByTime(1000);
      expect(loadState(ctx, storage).activeOwner).toBe("teen");
    });

    it("does not throw when the write fails", () => {
      const saver = createDebouncedSaver(10, throwingStorage);
      saver.save(defaultState(ctx));
      expect(() => vi.advanceTimersByTime(10)).not.toThrow();
    });
  });
});

describe("share link", () => {
  const shared = {
    activeOwner: "teen",
    prefs: {
      ...defaultOwnerPrefs(ctx),
      year: 2028,
      format: "agenda" as const,
      language: "en" as const,
      colors: { header: "#112233" },
      show: { holidays: false, birthdays: true, special: true },
    },
  };

  it("round-trips through the hash", () => {
    const hash = buildShareHash(shared);
    expect(hash.startsWith("#p=")).toBe(true);
    expect(hash).toMatch(/^#p=[A-Za-z0-9_-]+$/);
    expect(parseShareHash(hash, ctx)).toEqual({ shared, print: false });
  });

  it("carries the print flag", () => {
    const hash = buildShareHash(shared, { print: true });
    expect(hash.endsWith("&print=1")).toBe(true);
    expect(parseShareHash(hash, ctx).print).toBe(true);
    expect(parseShareHash("#print=1", ctx)).toEqual({
      shared: null,
      print: true,
    });
  });

  it("round-trips non-ASCII content", () => {
    const hash = buildShareHash({
      ...shared,
      prefs: { ...shared.prefs, palette: "forest" },
    });
    expect(parseShareHash(hash, ctx).shared).not.toBeNull();
    // Direct check of the UTF-8 path with an unknown extra field that normalization drops.
    const json = JSON.stringify({
      schema: 1,
      activeOwner: "work",
      prefs: { x: "ñandú ✓" },
    });
    const bytes = new TextEncoder().encode(json);
    const encoded = btoa(String.fromCharCode(...bytes))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    expect(parseShareHash(`#p=${encoded}`, ctx).shared?.activeOwner).toBe(
      "work",
    );
  });

  it("returns null shared for garbage", () => {
    for (const hash of [
      "",
      "#",
      "#p=",
      "#p=@@@",
      "#p=e30",
      "#p=bm90LWpzb24",
      "#x=1",
    ]) {
      expect(parseShareHash(hash, ctx).shared).toBeNull();
    }
    expect(parseShareHash(`#p=${"A".repeat(5000)}`, ctx).shared).toBeNull();
  });

  it("rejects unknown owners and normalizes out-of-range values", () => {
    expect(
      parseShareHash(buildShareHash({ ...shared, activeOwner: "ghost" }), ctx)
        .shared,
    ).toBeNull();
    const hash = buildShareHash({
      activeOwner: "family",
      prefs: { ...shared.prefs, year: 2040, background: "gone" as never },
    });
    const parsed = parseShareHash(hash, ctx).shared;
    expect(parsed?.prefs.year).toBe(2027);
    expect(BACKGROUND_IDS).toContain(parsed?.prefs.background);
  });
});
