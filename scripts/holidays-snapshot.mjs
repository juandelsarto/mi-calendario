// Downloads the official Argentine holidays for the current and next year
// and writes a normalized snapshot to src/data/holidays/snapshot.json.
// Run by hand with: pnpm holidays:update
//
// The type mapping mirrors src/domain/holidays.ts (a test checks that the
// generated snapshot parses with the domain schema).
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { z } from "zod";

const SOURCE = "https://api.argentinadatos.com";
const TIMEOUT_MS = 10_000;
const OUTPUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../src/data/holidays/snapshot.json",
);

const TYPE_MAP = {
  inamovible: "fixed",
  trasladable: "movable",
  puente: "bridge",
};

const apiEntrySchema = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tipo: z.string(),
  nombre: z.string().min(1),
});

function normalize(entries, year) {
  const unknownTypes = new Set();
  const holidays = entries.map((entry) => {
    const [y, m, d] = entry.fecha.split("-").map(Number);
    if (y !== year) {
      throw new Error(`Entry ${entry.fecha} does not belong to ${year}`);
    }
    const probe = new Date(Date.UTC(y, m - 1, d));
    if (probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
      throw new Error(`Invalid date ${entry.fecha}`);
    }
    const type = TYPE_MAP[entry.tipo.trim().toLowerCase()] ?? "other";
    if (type === "other") unknownTypes.add(entry.tipo);
    return { month: m, day: d, type, name: entry.nombre.trim() };
  });
  holidays.sort((a, b) => a.month - b.month || a.day - b.day);
  return { holidays, unknownTypes };
}

async function fetchYear(year) {
  const response = await fetch(`${SOURCE}/v1/feriados/${year}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for year ${year}`);
  }
  const entries = z.array(apiEntrySchema).parse(await response.json());
  return normalize(entries, year);
}

const currentYear = new Date().getFullYear();
const years = {};
for (const year of [currentYear, currentYear + 1]) {
  const result = await fetchYear(year);
  if (result === null || result.holidays.length === 0) {
    console.warn(`Year ${year}: not available, omitted from the snapshot.`);
    continue;
  }
  if (result.unknownTypes.size > 0) {
    console.warn(
      `Year ${year}: unknown types mapped to "other": ${[...result.unknownTypes].join(", ")}`,
    );
  }
  years[String(year)] = result.holidays;
  console.log(`Year ${year}: ${result.holidays.length} holidays.`);
}

if (Object.keys(years).length === 0) {
  throw new Error("No year available; the snapshot was not written.");
}

const snapshot = {
  generatedAt: new Date().toISOString(),
  source: SOURCE,
  years,
};
await mkdir(dirname(OUTPUT), { recursive: true });
await writeFile(OUTPUT, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
console.log(`Wrote ${OUTPUT}`);
