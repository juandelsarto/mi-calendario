import { describe, expect, it } from "vitest";

import { buildPageCss, printContentSize } from "./print-format";

describe("print format", () => {
  it("emits an A4 landscape @page rule", () => {
    const css = buildPageCss("a4");
    expect(css).toContain("@page { size: A4 landscape; margin: 10mm; }");
    expect(css).toContain("--print-page-width: 277mm");
  });

  it("emits a 148 x 210 mm @page rule for the agenda", () => {
    const css = buildPageCss("agenda");
    expect(css).toContain("@page { size: 148mm 210mm; margin: 8mm; }");
    expect(css).toContain("--print-page-width: 132mm");
  });

  it("keeps the content strictly inside the printable area", () => {
    expect(printContentSize("a4").heightMm).toBeLessThan(190);
    expect(printContentSize("agenda").heightMm).toBeLessThan(194);
  });
});
