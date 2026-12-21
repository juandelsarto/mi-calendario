import { es } from "../../src/i18n/es";

import { FIXED_YEAR, expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    es.app.title,
  );
});

test("loads the calendar with the sample data badge and the month navigator", async ({
  page,
}) => {
  await expect(
    page.getByRole("button", { name: es.header.sampleBadge }),
  ).toBeVisible();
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

test("switching profile changes the legend and the dates", async ({ page }) => {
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
