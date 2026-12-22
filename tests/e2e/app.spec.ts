import { es } from "../../src/i18n/es";

import { FIXED_YEAR, expect, test } from "./fixtures";

import type { Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    es.app.title,
  );
});

test("loads the calendar with the sample data badge and the month navigator", async ({
  page,
}) => {
  // Plain text with its explanation for screen readers, not a control.
  await expect(page.getByText(es.header.sampleBadge)).toBeVisible();
  await expect(
    page.getByRole("button", { name: es.header.sampleBadge }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: es.calendar.regionLabel }),
  ).toBeVisible();
  const nav = page.getByRole("navigation", { name: es.calendar.monthsNav });
  await expect(nav.getByRole("button")).toHaveCount(12);
  // The fixed clock puts "today" in March.
  await expect(nav.getByRole("button", { name: /^marzo$/i })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(page.locator("caption").first()).toContainText(
    String(FIXED_YEAR),
  );
});

/** On narrow screens the legend sits behind a "Referencias" disclosure. */
async function openLegendIfCollapsed(page: Page) {
  const toggle = page.getByRole("button", { name: es.legend.title });
  if (
    (await toggle.isVisible()) &&
    (await toggle.getAttribute("aria-expanded")) === "false"
  ) {
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
  }
}

test("switching profile changes the legend and the dates", async ({ page }) => {
  await openLegendIfCollapsed(page);
  await page.getByRole("combobox", { name: es.header.ownerLabel }).click();
  await page.getByRole("option", { name: "Agenda de trabajo" }).click();
  await expect(page.getByText(es.legend.noBirthdays)).toBeVisible();

  await page.getByRole("combobox", { name: es.header.ownerLabel }).click();
  await page.getByRole("option", { name: "Familia" }).click();
  await expect(page.getByText(es.legend.noBirthdays)).toBeHidden();
});

test("changing the year updates the calendar", async ({ page }) => {
  await page.getByRole("combobox", { name: es.header.yearLabel }).click();
  await page.getByRole("option", { name: String(FIXED_YEAR + 1) }).click();
  await expect(page.locator("caption").first()).toContainText(
    String(FIXED_YEAR + 1),
  );
});

test("clicking a month in the navigator scrolls the calendar container and marks it current", async ({
  page,
}) => {
  const scroller = page.getByRole("region", { name: es.calendar.regionLabel });
  const nav = page.getByRole("navigation", { name: es.calendar.monthsNav });
  const before = await scroller.evaluate((el) => el.scrollTop);
  const pageScrollBefore = await page.evaluate(() => window.scrollY);

  await nav.getByRole("button", { name: /^octubre$/i }).click();

  await expect
    .poll(() => scroller.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(before);
  await expect(nav.getByRole("button", { name: /^octubre$/i })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(
    nav.getByRole("button", { name: /^marzo$/i }),
  ).not.toHaveAttribute("aria-current", "true");
  // The page itself never scrolls (it would move the host page inside an iframe).
  expect(await page.evaluate(() => window.scrollY)).toBe(pageScrollBefore);
});

test("the customize sheet opens, closes with Escape and returns the focus", async ({
  page,
}) => {
  const trigger = page.getByRole("button", { name: es.customize.title });
  await trigger.click();
  const sheet = page.getByRole("dialog", { name: es.customize.title });
  await expect(sheet).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("nothing is focused automatically on load", async ({ page }) => {
  const active = await page.evaluate(() => document.activeElement?.tagName);
  expect(active).toBe("BODY");
});

test("only the calendar area scrolls, never the document", async ({ page }) => {
  const overflow = await page.evaluate(() => ({
    document:
      document.documentElement.scrollHeight >
      document.documentElement.clientHeight,
    horizontal:
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  }));
  expect(overflow).toEqual({ document: false, horizontal: false });
});

test("a multi-day range shows its name once per week row but keeps the full accessible text", async ({
  page,
}) => {
  const section = page.locator('section[data-month="7"]');
  const rangeName = "Vacaciones de invierno";
  await expect(
    section.locator(`li[title^="${rangeName}"]`).first(),
  ).toBeAttached();
  const rows = section.locator("tbody tr").filter({
    has: page.locator(`li[title^="${rangeName}"]`),
  });
  const rowCount = await rows.count();
  expect(rowCount).toBeGreaterThanOrEqual(2);
  for (let index = 0; index < rowCount; index += 1) {
    const labelled = await rows
      .nth(index)
      .locator(`li[title^="${rangeName}"]`)
      .evaluateAll(
        (items) => items.filter((item) => item.textContent?.trim()).length,
      );
    expect(labelled).toBe(1);
  }
  // Every day cell still speaks the full text.
  const spoken = section.locator("td", {
    has: page.locator(`.sr-only:has-text("${rangeName}")`),
  });
  expect(await spoken.count()).toBeGreaterThan(rowCount);
});
