import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("print media shows the 12 months and hides the screen UI", async ({
  page,
}) => {
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".print-page")).toHaveCount(12);
  await expect(page.locator(".print-page").first()).toBeVisible();
  await expect(page.locator("[data-screen-only]")).toBeHidden();
});

test("the A4 PDF has exactly 12 pages", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "page.pdf() only works in Chromium");
  const pdf = await page.pdf({
    preferCSSPageSize: true,
    printBackground: true,
  });
  const text = pdf.toString("latin1");
  const pages = text.match(/\/Type\s*\/Page(?![A-Za-z])/g) ?? [];
  expect(pages).toHaveLength(12);
});
