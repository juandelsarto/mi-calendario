import { createContext, useContext, useMemo, type ReactNode } from "react";

import { useMediaQuery } from "@/hooks/use-media-query";

import { useEmbedded } from "./use-embedded";

export interface EmbedState {
  /** The demo runs inside an iframe (for example the portfolio page). */
  isEmbedded: boolean;
  /** The frame is too short for the full UI: show the showcase mode. */
  isCompact: boolean;
}

/** Below this viewport height (px) the demo shows the read-only showcase. */
export const COMPACT_MAX_HEIGHT = 420;
const COMPACT_QUERY = `(max-height: ${COMPACT_MAX_HEIGHT - 0.02}px)`;

const EmbedContext = createContext<EmbedState>({
  isEmbedded: false,
  isCompact: false,
});

export function EmbedProvider({ children }: { children: ReactNode }) {
  const isEmbedded = useEmbedded();
  const isCompact = useMediaQuery(COMPACT_QUERY);
  const value = useMemo(
    () => ({ isEmbedded, isCompact }),
    [isEmbedded, isCompact],
  );
  return (
    <EmbedContext.Provider value={value}>{children}</EmbedContext.Provider>
  );
}

export function useEmbed(): EmbedState {
  return useContext(EmbedContext);
}
