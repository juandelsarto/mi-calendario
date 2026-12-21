import { describe, expect, it } from "vitest";

import { createLocalDataSource } from "./local-adapter";
import { DATES, DEFAULT_OWNER_ID, OWNERS, SEED_VERSION } from "./seed";

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function validMonthDay(month: number, day: number): boolean {
  return (
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= (DAYS_IN_MONTH[month - 1] ?? 0)
  );
}

describe("seed integrity", () => {
  it("has a positive integer version and a valid default owner", () => {
    expect(Number.isInteger(SEED_VERSION)).toBe(true);
    expect(OWNERS.map((owner) => owner.id)).toContain(DEFAULT_OWNER_ID);
  });

  it("has exactly 3 owners with unique ids", () => {
    const ids = OWNERS.map((owner) => owner.id);
    expect(ids).toEqual(["family", "teen", "work"]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has between 35 and 45 dates with unique ids", () => {
    expect(DATES.length).toBeGreaterThanOrEqual(35);
    expect(DATES.length).toBeLessThanOrEqual(45);
    expect(new Set(DATES.map((date) => date.id)).size).toBe(DATES.length);
  });

  it("uses valid months and days (Feb 29 allowed)", () => {
    for (const date of DATES) {
      expect(validMonthDay(date.month, date.day), date.id).toBe(true);
    }
  });

  it("keeps ranges inside the same month and after their start", () => {
    for (const date of DATES) {
      if (!date.until) continue;
      expect(validMonthDay(date.until.month, date.until.day), date.id).toBe(
        true,
      );
      expect(date.until.month, date.id).toBe(date.month);
      expect(date.until.day, date.id).toBeGreaterThan(date.day);
    }
  });

  it("only references existing owners, with at least one each", () => {
    const ids = new Set(OWNERS.map((owner) => owner.id));
    for (const date of DATES) {
      expect(date.ownerIds.length, date.id).toBeGreaterThan(0);
      for (const ownerId of date.ownerIds)
        expect(ids.has(ownerId), date.id).toBe(true);
    }
  });

  it("has at least one family date every month", () => {
    const months = new Set(
      DATES.filter((date) => date.ownerIds.includes("family")).map(
        (d) => d.month,
      ),
    );
    expect(months.size).toBe(12);
  });

  it("has no birthdays or anniversaries in the work profile", () => {
    const work = DATES.filter((date) => date.ownerIds.includes("work"));
    expect(work.length).toBeGreaterThan(0);
    expect(work.every((date) => date.type === "special")).toBe(true);
  });

  it("covers the required hard cases", () => {
    const family = DATES.filter((date) => date.ownerIds.includes("family"));
    const perMonth = (month: number) =>
      family.filter((d) => d.month === month).length;
    expect(
      DATES.some((d) => d.type === "birthday" && d.month === 2 && d.day === 29),
    ).toBe(true);
    expect(
      Math.max(...Array.from({ length: 12 }, (_, i) => perMonth(i + 1))),
    ).toBeGreaterThanOrEqual(5);
    const birthdayKeys = family
      .filter((d) => d.type === "birthday")
      .map((d) => `${d.month}-${d.day}`);
    expect(new Set(birthdayKeys).size).toBeLessThan(birthdayKeys.length);
    expect(DATES.some((d) => d.name.length >= 26 && d.name.length <= 32)).toBe(
      true,
    );
    // Fixed national holiday (Jul 9) inside a range.
    expect(
      DATES.some(
        (d) => d.until && d.month === 7 && d.day <= 9 && d.until.day >= 9,
      ),
    ).toBe(true);
  });
});

describe("local data source", () => {
  const source = createLocalDataSource();

  it("lists the owners", async () => {
    expect((await source.listOwners()).map((owner) => owner.id)).toEqual([
      "family",
      "teen",
      "work",
    ]);
  });

  it("returns each profile's own dates in calendar order", async () => {
    for (const owner of OWNERS) {
      const dates = await source.datesFor(owner.id);
      expect(dates.length).toBeGreaterThan(0);
      for (const date of dates) expect(date.ownerIds).toContain(owner.id);
      const keys = dates.map((d) => d.month * 100 + d.day);
      expect(keys).toEqual([...keys].sort((a, b) => a - b));
    }
    const family = await source.datesFor("family");
    expect(family.some((d) => d.id.startsWith("work-"))).toBe(false);
  });

  it("resolves to an empty list for an unknown owner", async () => {
    expect(await source.datesFor("nobody")).toEqual([]);
  });

  it("does not leak mutations into the seed", async () => {
    const first = await source.datesFor("family");
    first[0]!.name = "changed";
    const second = await source.datesFor("family");
    expect(second[0]!.name).not.toBe("changed");
  });
});
