import { useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import { msToNextStep, timeLeft } from "@/stores/chess-clock.utils";
import { gameOutcome, useGameStore } from "@/stores/game.store";

/**
 * Runs the chess clock of the game, if it has one: from the first move to the end,
 * except while `isPaused` or while the app is hidden.
 */
export function useChessClock(isPaused: boolean): void {
  const { game, position, clockSince } = useGameStore(
    useShallow((state) => ({
      game: state.game,
      position: state.position,
      clockSince: state.clockSince,
    })),
  );
  const { resumeClock, pauseClock, tickClock } = useGameStore.getState();
  const isRunning =
    !isPaused &&
    game.clock !== undefined &&
    game.moves.length > 0 &&
    gameOutcome({ game, position }) === null;

  useEffect(() => {
    if (!isRunning) return;

    /** Follows the visibility of the app. */
    const sync = () => (document.visibilityState === "visible" ? resumeClock() : pauseClock());
    sync();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pageshow", sync);
    window.addEventListener("pagehide", pauseClock);

    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("pagehide", pauseClock);
      pauseClock();
    };
  }, [isRunning, resumeClock, pauseClock]);

  // Every change of the game brings the used time up to date, so the next step counts from now.
  useEffect(() => {
    if (clockSince === null || !game.clock) return;

    const timer = setTimeout(tickClock, msToNextStep(timeLeft(game.clock, position.turn)));

    return () => clearTimeout(timer);
  }, [clockSince, game, position, tickClock]);
}
