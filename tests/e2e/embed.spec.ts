import { es } from "../../src/i18n/es";

import { expect, test } from "./fixtures";

import type { Page } from "@playwright/test";

const APP_ORIGIN = "http://localhost:4173";
const PARENT_ORIGIN = "http://marco.test";
const OTHER_ORIGIN = "http://otro.test";

/** Serves a bare host page that embeds the demo in an iframe of the given size. */
async function openHost(
  page: Page,
  origin: string,
  size: { width: number; height: number },
  src = `${APP_ORIGIN}/`,
) {
  await page.route(`${origin}/**`, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><html lang="es"><head><title>Host</title></head><body style="margin:0"><iframe title="demo" src="${src}" width="${size.width}" height="${size.height}" style="border:0"></iframe></body></html>`,
    }),
  );
  await page.goto(`${origin}/`);
}

test.describe("embedded in the allowed parent frame", () => {
  test("full mode offers 'print in a new tab' with the state in the hash", async ({
    page,
  }) => {
    await openHost(page, PARENT_ORIGIN, { width: 820, height: 640 });
    const frame = page.frameLocator("iframe");
    const link = frame.getByRole("link", { name: es.header.printNewTab });
    await expect(link).toBeVisible();
    const href = (await link.getAttribute("href")) ?? "";
    expect(href).toContain("#p=");
    expect(href).toContain("&print=1");
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);
    // The inline print button is replaced by the link.
    await expect(
      frame.getByRole("button", { name: es.header.print, exact: true }),
    ).toHaveCount(0);
  });

  test("nothing steals the focus inside the frame", async ({ page }) => {
    await openHost(page, PARENT_ORIGIN, { width: 820, height: 640 });
    await expect(
      page.frameLocator("iframe").getByRole("heading", { level: 1 }),
    ).toBeVisible();
    const frame = page.frames().find((f) => f !== page.mainFrame());
    expect(await frame?.evaluate(() => document.activeElement?.tagName)).toBe(
      "BODY",
    );
  });

  test("showcase mode in a short frame shows the demo link and no controls", async ({
    page,
  }) => {
    await openHost(page, PARENT_ORIGIN, { width: 360, height: 175 });
    const frame = page.frameLocator("iframe");
    const link = frame.getByRole("link", { name: es.showcase.open });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(
      frame.getByRole("button", { name: es.customize.title }),
    ).toHaveCount(0);
    await expect(
      frame.getByRole("navigation", { name: es.calendar.monthsNav }),
    ).toHaveCount(0);
  });

  test("the print link opens the print banner without focusing anything", async ({
    page,
  }) => {
    await openHost(page, PARENT_ORIGIN, { width: 820, height: 640 });
    const href = await page
      .frameLocator("iframe")
      .getByRole("link", { name: es.header.printNewTab })
      .getAttribute("href");
    expect(href).toBeTruthy();

    await page.goto(href ?? "/");
    await expect(page.getByText(es.print.bannerText)).toBeVisible();
    await expect(
      page.getByRole("button", { name: es.print.bannerButton }),
    ).toBeVisible();
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe(
      "BODY",
    );
  });
});

test("a parent frame that is not allowed cannot embed the demo", async ({
  page,
  cspViolations,
}) => {
  await openHost(page, OTHER_ORIGIN, { width: 820, height: 640 });
  await expect
    .poll(() =>
      page
        .frames()
        .find((f) => f !== page.mainFrame())
        ?.url(),
    )
    .toMatch(/^chrome-error:/);
  await expect(
    page.frameLocator("iframe").getByRole("heading", { level: 1 }),
  ).toHaveCount(0);
  // The browser reports the refused frame in the parent console: expected here.
  cspViolations.length = 0;
});
