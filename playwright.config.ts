import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;
export const BASE_URL = `http://localhost:${PORT}`;
/** Simulated parent frame: the preview server adds it to frame-ancestors (see vite.config.ts). */
export const EMBED_TEST_ORIGIN = "http://marco.test";

const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    locale: "es-AR",
    timezoneId: "America/Argentina/Buenos_Aires",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
        // The simulated parent (http://marco.test) is a "public" origin embedding localhost:
        // Chromium would block that as a local network access. Test browser only.
        launchOptions: {
          args: ["--disable-features=LocalNetworkAccessChecks"],
        },
      },
    },
    {
      name: "webkit",
      use: {
        ...devices["Desktop Safari"],
        viewport: { width: 1440, height: 900 },
      },
      testMatch: ["app.spec.ts", "a11y.spec.ts"],
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
      testMatch: ["app.spec.ts", "a11y.spec.ts"],
    },
  ],
  webServer: {
    command: `pnpm build && pnpm preview --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 180_000,
    env: { EMBED_TEST_ORIGIN },
  },
});
