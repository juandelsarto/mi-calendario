import { describe, expect, it } from "vitest";

import { defaultOwnerPrefs } from "./preferences";
import { buildShareUrl, parseShareHash } from "./share-link";

const ctx = { currentYear: 2027, seedVersion: 1, ownerIds: ["family", "teen"] };
const shared = {
  activeOwner: "teen",
  prefs: { ...defaultOwnerPrefs(ctx), format: "agenda" as const },
};

describe("buildShareUrl", () => {
  it("replaces the current hash and keeps path and query", () => {
    const url = buildShareUrl("https://demo.test/app/?x=1#old", shared);
    expect(url.startsWith("https://demo.test/app/?x=1#p=")).toBe(true);
    expect(url).not.toContain("#old");
    expect(url).not.toContain("print=1");
  });

  it("adds print=1 for the print link and round-trips the state", () => {
    const url = buildShareUrl("https://demo.test/", shared, { print: true });
    expect(url.endsWith("&print=1")).toBe(true);
    const parsed = parseShareHash(url.slice(url.indexOf("#")), ctx);
    expect(parsed.print).toBe(true);
    expect(parsed.shared?.activeOwner).toBe("teen");
    expect(parsed.shared?.prefs.format).toBe("agenda");
  });

  it("ignores an invalid hash silently", () => {
    const parsed = parseShareHash("#p=not-valid&print=1", ctx);
    expect(parsed.shared).toBeNull();
    expect(parsed.print).toBe(true);
  });
});
