// Ids only. The SVG artwork is built in Stage 5 and keyed by these ids.
export const BACKGROUND_IDS = [
  "confetti",
  "balloons",
  "hearts",
  "plain",
] as const;

export type BackgroundId = (typeof BACKGROUND_IDS)[number];

export const DEFAULT_BACKGROUND_ID: BackgroundId = "confetti";

export function isBackgroundId(value: unknown): value is BackgroundId {
  return (
    typeof value === "string" &&
    (BACKGROUND_IDS as readonly string[]).includes(value)
  );
}
