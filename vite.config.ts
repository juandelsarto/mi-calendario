import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

interface VercelHeaderRule {
  source: string;
  headers: { key: string; value: string }[];
}

/**
 * Single source of truth: `vercel.json`. The preview server sends the same
 * headers as production. `pnpm dev` sends no CSP on purpose.
 * See docs/decisions/embed-and-csp.md.
 */
function readPreviewHeaders(): Record<string, string> {
  const config = JSON.parse(
    readFileSync(new URL("./vercel.json", import.meta.url), "utf8"),
  ) as {
    headers: VercelHeaderRule[];
  };
  const rule = config.headers.find((entry) => entry.source === "/(.*)");
  if (!rule) throw new Error("vercel.json: missing the /(.*) header rule");

  const headers: Record<string, string> = {};
  for (const { key, value } of rule.headers) headers[key] = value;

  // Only for the Playwright e2e run (it defines EMBED_TEST_ORIGIN; production never does):
  // - the simulated parent frame is added to frame-ancestors, and
  // - upgrade-insecure-requests is dropped, because the preview is plain http and WebKit
  //   would upgrade the asset requests to https and break the page. Production keeps it
  //   (vercel.json, guarded by tests/unit/headers.test.ts).
  const embedTestOrigin = process.env.EMBED_TEST_ORIGIN;
  const csp = headers["Content-Security-Policy"];
  if (embedTestOrigin && csp) {
    headers["Content-Security-Policy"] = csp
      .replace(
        /frame-ancestors ([^;]*)/,
        (_match, origins: string) =>
          `frame-ancestors ${origins} ${embedTestOrigin}`,
      )
      .replace(/;\s*upgrade-insecure-requests/, "");
  }
  return headers;
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  preview: {
    headers: readPreviewHeaders(),
  },
});
