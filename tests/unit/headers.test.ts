import { describe, expect, it } from "vitest";

import vercelJson from "../../vercel.json?raw";

interface HeaderRule {
  source: string;
  headers: { key: string; value: string }[];
}

const config = JSON.parse(vercelJson) as {
  headers: HeaderRule[];
};

const allHeaders = config.headers.flatMap((rule) => rule.headers);
const rootRule = config.headers.find((rule) => rule.source === "/(.*)");
const csp =
  rootRule?.headers.find((header) => header.key === "Content-Security-Policy")
    ?.value ?? "";

function directive(name: string): string[] {
  const entry = csp
    .split(";")
    .map((part) => part.trim().split(/\s+/))
    .find(([key]) => key === name);
  return entry ? entry.slice(1) : [];
}

describe("vercel.json headers", () => {
  it("defines a CSP on every route", () => {
    expect(csp).not.toBe("");
  });

  it("allows exactly two frame ancestors", () => {
    expect(directive("frame-ancestors").sort()).toEqual(
      [
        "https://portfolio-juandelsarto.vercel.app",
        "https://www.juancruzdelsarto.com",
      ].sort(),
    );
  });

  it("never allows wildcards, localhost or wildcard vercel.app in frame-ancestors", () => {
    const ancestors = directive("frame-ancestors").join(" ");
    expect(ancestors).not.toContain("*");
    expect(ancestors).not.toContain("localhost");
    expect(ancestors).not.toContain("127.0.0.1");
    expect(ancestors).not.toMatch(/\*\.vercel\.app/);
  });

  it("does not set X-Frame-Options", () => {
    const keys = allHeaders.map((header) => header.key.toLowerCase());
    expect(keys).not.toContain("x-frame-options");
  });

  it("keeps script-src strict", () => {
    const scriptSrc = directive("script-src");
    expect(scriptSrc).toEqual(["'self'"]);
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(scriptSrc).not.toContain("'unsafe-eval'");
  });

  it("blocks plugins and restricts base-uri and form-action", () => {
    expect(directive("object-src")).toEqual(["'none'"]);
    expect(directive("base-uri")).toEqual(["'none'"]);
    expect(directive("form-action")).toEqual(["'none'"]);
  });

  it("only talks to itself and the holidays API", () => {
    expect(directive("connect-src")).toEqual([
      "'self'",
      "https://api.argentinadatos.com",
    ]);
    expect(directive("font-src")).toEqual(["'self'"]);
  });

  it("hides the demo from search engines and caches assets immutably", () => {
    expect(allHeaders).toContainEqual({
      key: "X-Robots-Tag",
      value: "noindex, nofollow",
    });
    const assets = config.headers.find(
      (rule) => rule.source === "/assets/(.*)",
    );
    expect(assets?.headers[0]?.value).toContain("immutable");
  });
});
