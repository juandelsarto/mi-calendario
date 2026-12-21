import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PrintYear } from "./print-year";

const base = {
  year: 2027,
  language: "es" as const,
  weekStart: "monday" as const,
  background: "plain" as const,
  dates: [],
  holidays: [],
  show: { holidays: true, birthdays: true, special: true },
};

describe("PrintYear", () => {
  it("renders exactly 12 month pages", () => {
    const html = renderToStaticMarkup(<PrintYear {...base} format="a4" />);
    expect(html.match(/class="print-page"/g)).toHaveLength(12);
    expect(html).toContain("Enero 2027");
    expect(html).toContain("Diciembre 2027");
  });

  it("emits the @page rule of the selected format", () => {
    const a4 = renderToStaticMarkup(<PrintYear {...base} format="a4" />);
    expect(a4).toContain("@page { size: A4 landscape; margin: 10mm; }");
    const agenda = renderToStaticMarkup(
      <PrintYear {...base} format="agenda" />,
    );
    expect(agenda).toContain("@page { size: 148mm 210mm; margin: 8mm; }");
  });

  it("follows the calendar language and week start", () => {
    const html = renderToStaticMarkup(
      <PrintYear {...base} language="en" weekStart="sunday" format="a4" />,
    );
    expect(html).toContain("January 2027");
    expect(html).toContain('lang="en-US"');
    expect(html.indexOf(">Sun<")).toBeLessThan(html.indexOf(">Mon<"));
  });
});
