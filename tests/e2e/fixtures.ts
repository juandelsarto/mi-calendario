import { test as base, expect } from "@playwright/test";

import snapshot from "../../src/data/holidays/snapshot.json" with { type: "json" };

/** Fixed "today" for every test, so the visible year and month never depend on the real clock. */
export const FIXED_NOW = new Date("2026-03-15T15:00:00-03:00");
export const FIXED_YEAR = 2026;

const API_TYPES: Record<string, string> = {
  fixed: "inamovible",
  movable: "trasladable",
  bridge: "puente",
  other: "no_laborable",
};

interface SnapshotHoliday {
  month: number;
  day: number;
  type: string;
  name: string;
}

/** Holidays API payload for a year, built from the bundled snapshot (no network). */
function apiPayload(year: string) {
  const years = snapshot.years as Record<string, SnapshotHoliday[]>;
  return (years[year] ?? []).map((holiday) => ({
    fecha: `${year}-${String(holiday.month).padStart(2, "0")}-${String(holiday.day).padStart(2, "0")}`,
    tipo: API_TYPES[holiday.type] ?? "no_laborable",
    nombre: holiday.name,
  }));
}

export const test = base.extend<{ cspViolations: string[] }>({
  cspViolations: [
    async ({ page, context }, use) => {
      await context.clock.setFixedTime(FIXED_NOW);
      await context.route("https://api.argentinadatos.com/**", (route) => {
        const year = new URL(route.request().url()).pathname.split("/").pop();
        return route.fulfill({
          json: apiPayload(year ?? ""),
          headers: { "access-control-allow-origin": "*" },
        });
      });
      const violations: string[] = [];
      page.on("console", (message) => {
        const text = message.text();
        if (/content security policy/i.test(text)) violations.push(text);
      });
      await use(violations);
      expect(violations, "CSP violations in the console").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
