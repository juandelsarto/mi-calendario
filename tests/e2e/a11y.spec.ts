import AxeBuilder from "@axe-core/playwright";

import { es } from "../../src/i18n/es";

import { expect, test } from "./fixtures";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

function scan(page: import("@playwright/test").Page) {
  return new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("the main view has no WCAG 2.2 AA violations", async ({ page }) => {
  const results = await scan(page);
  expect(results.violations).toEqual([]);
});

test("the customize sheet has no WCAG 2.2 AA violations", async ({ page }) => {
  await page.getByRole("button", { name: es.customize.title }).click();
  await expect(
    page.getByRole("dialog", { name: es.customize.title }),
  ).toBeVisible();
  const results = await scan(page);
  expect(results.violations).toEqual([]);
});
