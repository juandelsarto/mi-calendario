// Checks the security headers of a deployed demo so the portfolio can embed it.
// Usage: node scripts/verify-embed.mjs <demo-url>   (or set DEMO_URL)
// Exit code 0 when everything is right, 1 otherwise.
//
// The browser-level check (a real iframe from each origin) is manual after a
// production deploy; see docs/decisions/embed-and-csp.md.

const EXPECTED_ANCESTORS = [
  "https://www.juancruzdelsarto.com",
  "https://portfolio-juandelsarto.vercel.app",
];

const rawUrl = process.argv[2] ?? process.env.DEMO_URL;
if (!rawUrl) {
  console.error(
    "Usage: node scripts/verify-embed.mjs <demo-url>  (or DEMO_URL)",
  );
  process.exit(1);
}

const failures = [];
function check(ok, message) {
  console.log(`${ok ? "OK  " : "FAIL"} ${message}`);
  if (!ok) failures.push(message);
}

let url;
try {
  url = new URL(rawUrl);
} catch {
  console.error(`Invalid URL: ${rawUrl}`);
  process.exit(1);
}

const response = await fetch(url, { redirect: "follow" });
check(response.ok, `GET ${url.href} answers 2xx (got ${response.status})`);

const csp = response.headers.get("content-security-policy") ?? "";
check(csp !== "", "Content-Security-Policy header is present");

const ancestors = (/(?:^|;)\s*frame-ancestors\s+([^;]*)/.exec(csp)?.[1] ?? "")
  .trim()
  .split(/\s+/)
  .filter(Boolean);
check(
  ancestors.length === EXPECTED_ANCESTORS.length &&
    EXPECTED_ANCESTORS.every((origin) => ancestors.includes(origin)),
  `frame-ancestors is exactly: ${EXPECTED_ANCESTORS.join(" ")} (got: ${ancestors.join(" ") || "none"})`,
);

check(
  !response.headers.has("x-frame-options"),
  "X-Frame-Options is absent (it would override frame-ancestors)",
);

const robots = response.headers.get("x-robots-tag") ?? "";
const html = await response.text();
check(
  /noindex/i.test(robots) ||
    /<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html),
  "noindex is present (X-Robots-Tag header or robots meta)",
);

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed.`);
  process.exit(1);
}
console.log("\nAll checks passed.");
