import { expect, test } from "./fixtures";

const ALLOWED_ANCESTORS = [
  "https://www.juancruzdelsarto.com",
  "https://portfolio-juandelsarto.vercel.app",
];

test("the preview server sends the production security headers", async ({
  request,
}) => {
  const response = await request.get("/");
  const headers = response.headers();
  const csp = headers["content-security-policy"] ?? "";

  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("script-src 'self'");
  const ancestors =
    /frame-ancestors ([^;]*)/.exec(csp)?.[1]?.split(/\s+/) ?? [];
  for (const origin of ALLOWED_ANCESTORS) expect(ancestors).toContain(origin);
  // Only the two production origins plus the simulated test parent, nothing else.
  expect(ancestors).toHaveLength(ALLOWED_ANCESTORS.length + 1);
  expect(ancestors.join(" ")).not.toContain("*");

  expect(headers["x-frame-options"]).toBeUndefined();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-robots-tag"]).toContain("noindex");
});

test("the app runs without CSP violations", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // The `cspViolations` fixture fails the test if anything was blocked.
});
