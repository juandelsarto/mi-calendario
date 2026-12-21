import type { Month } from "./dates";

/**
 * Picks the month that should be marked as current while scrolling.
 * `visibleHeights` maps a month to how many pixels of it are inside the scroll
 * container. The month with the most visible pixels wins; ties go to the
 * earlier month. When nothing is visible the previous value is kept.
 */
export function pickVisibleMonth(
  visibleHeights: ReadonlyMap<Month, number>,
  fallback: Month,
): Month {
  let best: Month | null = null;
  let bestHeight = 0;
  for (const [month, height] of visibleHeights) {
    if (height <= 0) continue;
    if (
      best === null ||
      height > bestHeight ||
      (height === bestHeight && month < best)
    ) {
      best = month;
      bestHeight = height;
    }
  }
  return best ?? fallback;
}
