import { useInterval } from "e-ink-ui-lib";
import { useCallback, useEffect, useRef, useState } from "react";
import { type AutoRefreshTurns, REFRESH_FRAME_MS } from "@/config/app.config";

/** Colour that covers the screen during a refresh, or null. */
export type RefreshFrame = "black" | "white" | null;

/** A full-screen flash that clears ghost images from an e-ink display. */
export interface ScreenRefresh {
  /** Current frame. */
  frame: RefreshFrame;
  /** Starts a refresh. */
  refresh: () => void;
}

/**
 * Flashes the screen black, then white, on request and, when `everyTurns` is
 * not 0, each time that many turns have been played.
 */
export function useScreenRefresh(turnsTaken: number, everyTurns: AutoRefreshTurns): ScreenRefresh {
  const [frame, setFrame] = useState<RefreshFrame>(null);
  const previousTurns = useRef(turnsTaken);
  const refresh = useCallback(() => setFrame("black"), []);

  useEffect(() => {
    const hasAdvanced = turnsTaken > previousTurns.current;
    previousTurns.current = turnsTaken;

    if (hasAdvanced && everyTurns > 0 && turnsTaken % everyTurns === 0) refresh();
  }, [turnsTaken, everyTurns, refresh]);

  // Black turns white, white disappears; without a frame the interval is paused.
  useInterval(
    () => setFrame(frame === "black" ? "white" : null),
    frame === null ? null : REFRESH_FRAME_MS,
  );

  return { frame, refresh };
}
