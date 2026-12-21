import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

import type { Month } from "@/domain/dates";
import { pickVisibleMonth } from "@/domain/visible-month";

const OBSERVER_THRESHOLDS = Array.from({ length: 21 }, (_, i) => i / 20);

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

interface VisibleMonthApi {
  currentMonth: Month;
  /** Scrolls the container (never the page) to the month and marks it current. */
  scrollToMonth: (month: Month, instant?: boolean) => void;
}

/**
 * Tracks which month section is most visible inside the scroll container and
 * lets callers scroll to a month by moving the container's own `scrollTop`.
 * Sections must carry `data-month="1".."12"`.
 */
export function useVisibleMonth(
  containerRef: RefObject<HTMLElement | null>,
  initialMonth: Month,
  resetKey: unknown,
): VisibleMonthApi {
  const [currentMonth, setCurrentMonth] = useState<Month>(initialMonth);
  const heights = useRef(new Map<Month, number>());
  const lockUntil = useRef(0);
  const currentRef = useRef<Month>(initialMonth);

  useEffect(() => {
    currentRef.current = currentMonth;
  }, [currentMonth]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === "undefined") return;
    const map = heights.current;
    map.clear();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const month = Number((entry.target as HTMLElement).dataset.month);
          map.set(month, entry.intersectionRect.height);
        }
        if (Date.now() < lockUntil.current) return;
        setCurrentMonth((previous) => pickVisibleMonth(map, previous));
      },
      { root: container, threshold: OBSERVER_THRESHOLDS },
    );
    container
      .querySelectorAll<HTMLElement>("[data-month]")
      .forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [containerRef, resetKey]);

  // Sections are as tall as the container, so a resize (fonts loading, rotating the
  // phone, a wrapped header) moves them: keep the current month aligned to the top.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    let lastHeight = container.clientHeight;
    const observer = new ResizeObserver(() => {
      if (container.clientHeight === lastHeight) return;
      lastHeight = container.clientHeight;
      const section = container.querySelector<HTMLElement>(
        `[data-month="${currentRef.current}"]`,
      );
      if (!section) return;
      container.scrollTop =
        section.getBoundingClientRect().top -
        container.getBoundingClientRect().top +
        container.scrollTop;
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef]);

  const scrollToMonth = useCallback(
    (month: Month, instant = false) => {
      const container = containerRef.current;
      const section = container?.querySelector<HTMLElement>(
        `[data-month="${month}"]`,
      );
      if (!container || !section) return;
      const top =
        section.getBoundingClientRect().top -
        container.getBoundingClientRect().top +
        container.scrollTop;
      const behavior = instant || prefersReducedMotion() ? "instant" : "smooth";
      // While a smooth scroll runs, ignore intermediate observer updates.
      lockUntil.current = behavior === "smooth" ? Date.now() + 700 : 0;
      setCurrentMonth(month);
      container.scrollTo({ top, behavior });
    },
    [containerRef],
  );

  return { currentMonth, scrollToMonth };
}
