import { createContext, useContext } from "react";

export interface EmbedState {
  /** The demo runs inside an iframe (for example the portfolio page). */
  isEmbedded: boolean;
  /** The frame is too short for the full UI: show the showcase mode. */
  isCompact: boolean;
}

/**
 * Stub for Stage 7: the real detection (`use-embedded`) will provide this context.
 * Until then the app always behaves as a standalone page.
 */
const EmbedContext = createContext<EmbedState>({
  isEmbedded: false,
  isCompact: false,
});

export const EmbedProvider = EmbedContext.Provider;

export function useEmbed(): EmbedState {
  return useContext(EmbedContext);
}
