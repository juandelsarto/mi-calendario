import { z } from "zod";

import {
  STATE_SCHEMA_VERSION,
  normalizeOwnerPrefs,
  type NormalizeContext,
  type OwnerPrefs,
} from "./preferences";

const MAX_ENCODED_LENGTH = 4096;

const payloadSchema = z.object({
  schema: z.literal(STATE_SCHEMA_VERSION),
  activeOwner: z.string(),
  prefs: z.record(z.string(), z.unknown()),
});

export interface SharedPrefs {
  activeOwner: string;
  prefs: OwnerPrefs;
}

export interface ParsedShareHash {
  /** Null when the hash carries no valid preferences. */
  shared: SharedPrefs | null;
  /** `print=1` was present: the page should open the print flow. */
  print: boolean;
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(encoded: string): string {
  const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

/** Builds `#p=<base64url JSON>` (plus `&print=1`). Everything in it is fictitious demo data. */
export function buildShareHash(
  shared: SharedPrefs,
  options: { print?: boolean } = {},
): string {
  const json = JSON.stringify({
    schema: STATE_SCHEMA_VERSION,
    activeOwner: shared.activeOwner,
    prefs: shared.prefs,
  });
  const print = options.print ? "&print=1" : "";
  return `#p=${toBase64Url(json)}${print}`;
}

/**
 * Absolute URL of this same page with the state in the hash: the current URL
 * without its own hash, plus `#p=…` (and `&print=1` for the print flow).
 */
export function buildShareUrl(
  currentHref: string,
  shared: SharedPrefs,
  options: { print?: boolean } = {},
): string {
  const base = currentHref.split("#")[0] ?? currentHref;
  return `${base}${buildShareHash(shared, options)}`;
}

/**
 * Reads the hash. Never throws: anything malformed yields `shared: null`.
 * Preferences go through the same field validation and normalization as stored ones.
 */
export function parseShareHash(
  hash: string,
  ctx: NormalizeContext,
): ParsedShareHash {
  const result: ParsedShareHash = { shared: null, print: false };
  try {
    const params = new URLSearchParams(hash.replace(/^#/, ""));
    result.print = params.get("print") === "1";
    const encoded = params.get("p");
    if (!encoded || encoded.length > MAX_ENCODED_LENGTH) return result;
    const payload = payloadSchema.safeParse(JSON.parse(fromBase64Url(encoded)));
    if (!payload.success) return result;
    if (!ctx.ownerIds.includes(payload.data.activeOwner)) return result;
    result.shared = {
      activeOwner: payload.data.activeOwner,
      prefs: normalizeOwnerPrefs(payload.data.prefs, ctx),
    };
  } catch {
    result.shared = null;
  }
  return result;
}
