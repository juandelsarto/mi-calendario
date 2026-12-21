import type { Format } from "@/state/preferences";

export interface PrintFormat {
  /** Paper width in mm, in the orientation it is printed. */
  widthMm: number;
  heightMm: number;
  marginMm: number;
  /** Value of the CSS `size` descriptor of `@page`. */
  pageSize: string;
}

/**
 * A4 landscape, and "agenda": A5 portrait (148 x 210 mm), a common size for
 * pocket planners and ring binders. See docs/decisions/printing.md.
 */
export const PRINT_FORMATS: Record<Format, PrintFormat> = {
  a4: { widthMm: 297, heightMm: 210, marginMm: 10, pageSize: "A4 landscape" },
  agenda: {
    widthMm: 148,
    heightMm: 210,
    marginMm: 8,
    pageSize: "148mm 210mm",
  },
};

/** Safety gap so rounding never pushes a page's content onto a new sheet. */
const SAFETY_MM = 1;

export function printContentSize(format: Format): {
  widthMm: number;
  heightMm: number;
} {
  const spec = PRINT_FORMATS[format];
  return {
    widthMm: spec.widthMm - spec.marginMm * 2,
    heightMm: spec.heightMm - spec.marginMm * 2 - SAFETY_MM,
  };
}

/** The `<style>` text: the `@page` rule plus the page size used by print.css. */
export function buildPageCss(format: Format): string {
  const spec = PRINT_FORMATS[format];
  const content = printContentSize(format);
  return [
    `@page { size: ${spec.pageSize}; margin: ${spec.marginMm}mm; }`,
    `:root { --print-page-width: ${content.widthMm}mm; --print-page-height: ${content.heightMm}mm; }`,
  ].join("\n");
}
