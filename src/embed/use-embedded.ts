import { useEffect, useSyncExternalStore } from "react";

/**
 * True when the page runs inside a frame. Reading `window.top` can throw in a
 * cross-origin frame; that also means we are embedded.
 */
export function detectEmbedded(win: Window | undefined = globalThis.window) {
  if (!win) return false;
  try {
    return win.self !== win.top;
  } catch {
    return true;
  }
}

const subscribeNever = () => () => {};

/** Embedded flag (false on the server); also mirrors it as `data-embedded` on <html>. */
export function useEmbedded(): boolean {
  const embedded = useSyncExternalStore(
    subscribeNever,
    () => detectEmbedded(),
    () => false,
  );
  useEffect(() => {
    const root = document.documentElement;
    if (embedded) root.setAttribute("data-embedded", "");
    else root.removeAttribute("data-embedded");
  }, [embedded]);
  return embedded;
}
