import { describe, expect, it } from "vitest";

import snapshotJson from "@/data/holidays/snapshot.json";

import {
  groupByMonth,
  mapApiType,
  mergeSnapshotWithFresh,
  parseApiResponse,
  snapshotSchema,
  type Holiday,
} from "./holidays";

const entry = (fecha: string, tipo: string, nombre = "Test") => ({
  fecha,
  tipo,
  nombre,
});

describe("mapApiType", () => {
  it("maps the known API types", () => {
    expect(mapApiType("inamovible")).toBe("fixed");
    expect(mapApiType("trasladable")).toBe("movable");
    expect(mapApiType("puente")).toBe("bridge");
  });

  it("maps unknown types to other, never to fixed", () => {
    expect(mapApiType("no laborable")).toBe("other");
    expect(mapApiType("")).toBe("other");
    expect(mapApiType("algo nuevo")).toBe("other");
  });
});

describe("parseApiResponse", () => {
  it("normalizes and sorts entries", () => {
    const result = parseApiResponse(
      [
        entry("2027-05-25", "inamovible", "Día de la Revolución de Mayo"),
        entry("2027-01-01", "inamovible", "Año nuevo"),
        entry("2027-03-24", "no laborable", "Otro"),
      ],
      2027,
    );
    expect(result).toEqual([
      { month: 1, day: 1, type: "fixed", name: "Año nuevo" },
      { month: 3, day: 24, type: "other", name: "Otro" },
      {
        month: 5,
        day: 25,
        type: "fixed",
        name: "Día de la Revolución de Mayo",
      },
    ]);
  });

  it("rejects a non-array payload", () => {
    expect(() => parseApiResponse({ error: "x" }, 2027)).toThrow();
  });

  it("rejects malformed dates and missing fields", () => {
    expect(() =>
      parseApiResponse([entry("2027/01/01", "puente")], 2027),
    ).toThrow();
    expect(() => parseApiResponse([{ fecha: "2027-01-01" }], 2027)).toThrow();
    expect(() =>
      parseApiResponse([entry("2027-01-01", "puente", "")], 2027),
    ).toThrow();
  });

  it("rejects dates that do not exist or belong to another year", () => {
    expect(() =>
      parseApiResponse([entry("2027-02-30", "puente")], 2027),
    ).toThrow();
    expect(() =>
      parseApiResponse([entry("2026-01-01", "puente")], 2027),
    ).toThrow();
  });

  it("accepts an empty list", () => {
    expect(parseApiResponse([], 2027)).toEqual([]);
  });
});

describe("groupByMonth", () => {
  it("returns all 12 months, with empty ones", () => {
    const holidays: Holiday[] = [
      { month: 3, day: 24, type: "fixed", name: "B" },
      { month: 3, day: 23, type: "bridge", name: "A" },
      { month: 12, day: 25, type: "fixed", name: "C" },
    ];
    const grouped = groupByMonth(holidays);
    expect(Object.keys(grouped)).toHaveLength(12);
    expect(grouped[1]).toEqual([]);
    expect(grouped[3]?.map((h) => h.day)).toEqual([23, 24]);
    expect(grouped[12]).toHaveLength(1);
  });
});

describe("mergeSnapshotWithFresh", () => {
  const snapshot: Holiday[] = [
    { month: 1, day: 1, type: "fixed", name: "Old" },
  ];

  it("lets fresh data replace the snapshot", () => {
    const fresh: Holiday[] = [
      { month: 2, day: 2, type: "bridge", name: "New" },
      { month: 2, day: 2, type: "bridge", name: "New" },
    ];
    expect(mergeSnapshotWithFresh(snapshot, fresh)).toEqual([fresh[0]]);
  });

  it("keeps the snapshot when fresh data is empty", () => {
    expect(mergeSnapshotWithFresh(snapshot, [])).toEqual(snapshot);
  });
});

describe("bundled snapshot", () => {
  it("matches the domain schema and has no duplicated years", () => {
    const parsed = snapshotSchema.parse(snapshotJson);
    expect(Object.keys(parsed.years).length).toBeGreaterThan(0);
  });
});
