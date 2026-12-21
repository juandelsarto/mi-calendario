import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { HolidaySnapshot } from "@/domain/holidays";

import {
  getHolidays,
  getInitialHolidays,
  holidaysCacheKey,
  revalidateHolidays,
} from "./holidays-source";

const snapshot: HolidaySnapshot = {
  generatedAt: "2026-12-01T00:00:00.000Z",
  source: "https://api.argentinadatos.com",
  years: {
    "2026": [{ month: 1, day: 1, type: "fixed", name: "Año nuevo" }],
  },
};

const apiBody = (year: number) => [
  { fecha: `${year}-01-01`, tipo: "inamovible", nombre: "Año nuevo" },
  { fecha: `${year}-03-23`, tipo: "puente", nombre: "Puente" },
];

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    data,
  };
}

const okResponse = (body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));

const fixedNow = () => new Date("2026-12-21T12:00:00.000Z");

describe("holidays source", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("returns the snapshot immediately, then fresh data and caches it", async () => {
    const storage = memoryStorage();
    const fetchImpl = vi.fn(() => okResponse(apiBody(2026)));
    const { initial, settled } = getHolidays(2026, {
      snapshot,
      storage,
      fetchImpl,
      now: fixedNow,
    });
    expect(initial.status).toBe("revalidating");
    expect(initial.origin).toBe("snapshot");
    expect(initial.dataDate).toBe(snapshot.generatedAt);
    expect(initial.holidays).toHaveLength(1);

    const final = await settled;
    expect(final.status).toBe("fresh");
    expect(final.origin).toBe("network");
    expect(final.dataDate).toBe("2026-12-21T12:00:00.000Z");
    expect(final.holidays).toHaveLength(2);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.argentinadatos.com/v1/feriados/2026",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    const cached = JSON.parse(storage.data.get(holidaysCacheKey(2026)) ?? "{}");
    expect(cached.fetchedAt).toBe("2026-12-21T12:00:00.000Z");
  });

  it("prefers a cache newer than the snapshot", () => {
    const storage = memoryStorage({
      [holidaysCacheKey(2026)]: JSON.stringify({
        fetchedAt: "2026-12-10T00:00:00.000Z",
        holidays: [{ month: 5, day: 1, type: "fixed", name: "Cached" }],
      }),
    });
    const state = getInitialHolidays(2026, { snapshot, storage });
    expect(state.origin).toBe("cache");
    expect(state.holidays[0]?.name).toBe("Cached");
  });

  it("ignores a cache older than the snapshot or corrupt", () => {
    const old = memoryStorage({
      [holidaysCacheKey(2026)]: JSON.stringify({
        fetchedAt: "2026-01-01T00:00:00.000Z",
        holidays: [{ month: 5, day: 1, type: "fixed", name: "Cached" }],
      }),
    });
    expect(getInitialHolidays(2026, { snapshot, storage: old }).origin).toBe(
      "snapshot",
    );
    const corrupt = memoryStorage({ [holidaysCacheKey(2026)]: "{nope" });
    expect(
      getInitialHolidays(2026, { snapshot, storage: corrupt }).origin,
    ).toBe("snapshot");
  });

  it("reports stale-error on an HTTP error and keeps the snapshot", async () => {
    const fetchImpl = vi.fn(() =>
      Promise.resolve(new Response("boom", { status: 500 })),
    );
    const final = await revalidateHolidays(2026, {
      snapshot,
      storage: null,
      fetchImpl,
    });
    expect(final.status).toBe("stale-error");
    expect(final.errorKind).toBe("http");
    expect(final.origin).toBe("snapshot");
    expect(final.holidays).toHaveLength(1);
  });

  it("reports stale-error on a network failure", async () => {
    const fetchImpl = vi.fn(() => Promise.reject(new TypeError("offline")));
    const final = await revalidateHolidays(2026, {
      snapshot,
      storage: null,
      fetchImpl,
    });
    expect(final.status).toBe("stale-error");
    expect(final.errorKind).toBe("network");
  });

  it("times out after 5 seconds", async () => {
    const fetchImpl = vi.fn(
      (_url: unknown, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
        }),
    );
    const promise = revalidateHolidays(2026, {
      snapshot,
      storage: null,
      fetchImpl,
    });
    await vi.advanceTimersByTimeAsync(4999);
    await vi.advanceTimersByTimeAsync(2);
    const final = await promise;
    expect(final.status).toBe("stale-error");
    expect(final.errorKind).toBe("timeout");
  });

  it("reports stale-error for an invalid response and does not cache it", async () => {
    const storage = memoryStorage();
    const fetchImpl = vi.fn(() => okResponse({ message: "not a list" }));
    const final = await revalidateHolidays(2026, {
      snapshot,
      storage,
      fetchImpl,
    });
    expect(final.status).toBe("stale-error");
    expect(final.errorKind).toBe("invalid");
    expect(storage.data.size).toBe(0);
  });

  it("reports missing-error for a year without snapshot and a failing request", async () => {
    const fetchImpl = vi.fn(() =>
      Promise.resolve(new Response("", { status: 404 })),
    );
    const { initial, settled } = getHolidays(2028, {
      snapshot,
      storage: null,
      fetchImpl,
    });
    expect(initial.holidays).toEqual([]);
    expect(initial.origin).toBeNull();
    const final = await settled;
    expect(final.status).toBe("missing-error");
    expect(final.errorKind).toBe("not-found");
    expect(final.dataDate).toBeNull();
  });

  it("recovers a year without snapshot when the request succeeds", async () => {
    const final = await revalidateHolidays(2028, {
      snapshot,
      storage: null,
      fetchImpl: () => okResponse(apiBody(2028)),
      now: fixedNow,
    });
    expect(final.status).toBe("fresh");
    expect(final.origin).toBe("network");
    expect(final.holidays).toHaveLength(2);
  });

  it("works when localStorage throws on read and write", async () => {
    const storage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
    };
    const final = await revalidateHolidays(2026, {
      snapshot,
      storage,
      fetchImpl: () => okResponse(apiBody(2026)),
      now: fixedNow,
    });
    expect(final.status).toBe("fresh");
    expect(final.holidays).toHaveLength(2);
  });

  it("deduplicates in-flight requests per year", async () => {
    const fetchImpl = vi.fn(() => okResponse(apiBody(2026)));
    const options = { snapshot, storage: null, fetchImpl, now: fixedNow };
    const [a, b] = await Promise.all([
      revalidateHolidays(2026, options),
      revalidateHolidays(2026, options),
    ]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(a.status).toBe("fresh");
    expect(b.status).toBe("fresh");
    await revalidateHolidays(2026, options);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("resolves with the initial state when the caller aborts", async () => {
    const controller = new AbortController();
    const fetchImpl = vi.fn(() => new Promise<Response>(() => {}));
    const promise = revalidateHolidays(2026, {
      snapshot,
      storage: null,
      fetchImpl,
      signal: controller.signal,
    });
    controller.abort();
    const final = await promise;
    expect(final.status).toBe("idle");
    expect(final.origin).toBe("snapshot");
    await vi.advanceTimersByTimeAsync(6000);
  });
});
