import { describe, expect, it } from "vitest";

// Every text file that ships with the demo (loaded as raw strings by Vite).
const modules = import.meta.glob(
  [
    "/src/**/*.{ts,tsx,json,css,svg,md,html}",
    "/public/**/*.{json,svg,txt,webmanifest}",
    "/docs/**/*.md",
    "/plans/**/*.md",
    "/README.md",
    "/index.html",
  ],
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

const files = Object.entries(modules);

// Generic guards for personal data. They carry no private terms: the
// private list lives outside the repository and is checked by a local script.
const PATTERNS: { name: string; regex: RegExp }[] = [
  { name: "email address", regex: /[\w.+-]+@[\w-]+\.[\w.-]{2,}/g },
  // International format, or a local number written with separators.
  {
    name: "phone number",
    regex: /\+\d{1,3}[\s.-]?\(?\d{1,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g,
  },
  { name: "phone number", regex: /\b\d{2,4}[\s.-]\d{3,4}[\s.-]\d{4}\b/g },
  // Argentine tax id (CUIT/CUIL): 11 digits written as NN-NNNNNNNN-N.
  { name: "tax id", regex: /\b\d{2}-\d{8}-\d\b/g },
  // Bank identifiers: CBU (22 digits) and IBAN-like strings.
  { name: "bank number", regex: /\b\d{22}\b/g },
  { name: "IBAN", regex: /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g },
  // Street addresses written as "<street> 1234".
  {
    name: "street address",
    regex:
      /\b(?:calle|avenida|av\.|pasaje|ruta)\s+[A-ZÁÉÍÓÚÑ][\wáéíóúñ]+(?:\s+[\wáéíóúñ]+)?\s+\d{2,5}\b/gi,
  },
];

describe("privacy guard", () => {
  it("scans a meaningful set of files", () => {
    expect(files.length).toBeGreaterThan(30);
  });

  for (const { name, regex } of PATTERNS) {
    it(`finds no ${name} in the shipped sources`, () => {
      const hits: string[] = [];
      for (const [path, text] of files) {
        for (const match of text.matchAll(regex)) {
          hits.push(`${path}: ${match[0]}`);
        }
      }
      expect(hits).toEqual([]);
    });
  }
});
