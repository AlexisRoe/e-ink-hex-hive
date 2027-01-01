import { useEffect, useMemo, useState } from "react";
import type { Position, Space } from "@/engine/hive.types";
import { heightAt } from "@/engine/position.utils";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { type ReplayGame, replayPositions, usedSpaces } from "./replay.utils";

/** Ways to move through a replay. */
export type ReplayStep = "first" | "back" | "forward" | "last";

/** Keys that do the same as the buttons. */
const STEP_KEYS: Readonly<Record<string, ReplayStep>> = {
  Home: "first",
  ArrowLeft: "back",
  ArrowRight: "forward",
  End: "last",
};

/** What the replay shows and the actions that change it. */
export interface ReplayState {
  /** Position after `turn` turns. */
  position: Position;
  /** Turns shown, from 0 to `lastTurn`. */
  turn: number;
  /** Number of turns in the replay. */
  lastTurn: number;
  /** Every space the game ever used, so that the view never has to move. */
  spaces: readonly Space[];
  /** Stack whose contents are shown, or null. */
  peek: Space | null;
  /** Goes to another turn. */
  go: (step: ReplayStep) => void;
  /** Shows the contents of a stack; any other space hides them. */
  setPeek: (space: Space | null) => void;
}

/** Steps through the turns of a game, by buttons or keys; Escape calls `onClose`. */
export function useReplay(game: ReplayGame, onClose: () => void): ReplayState {
  const positions = useMemo(() => replayPositions(game), [game]);
  const spaces = useMemo(() => usedSpaces(positions), [positions]);
  const [turn, setTurn] = useState(0);
  const [peek, setPeek] = useState<Space | null>(null);
  const lastTurn = positions.length - 1;
  const position = positions[turn] as Position;

  const go = (step: ReplayStep) => {
    setPeek(null);
    setTurn((current) => {
      const next = { first: 0, back: current - 1, forward: current + 1, last: lastTurn }[step];

      return Math.min(lastTurn, Math.max(0, next));
    });
  };

  const onKey = useStableCallback((event: KeyboardEvent) => {
    const step = STEP_KEYS[event.key];

    if (event.key === "Escape") onClose();
    else if (step) go(step);
  });

  useEffect(() => {
    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, [onKey]);

  return {
    position,
    turn,
    lastTurn,
    spaces,
    peek,
    go,
    setPeek: (space) =>
      setPeek(space !== null && heightAt(position.board, space) > 1 ? space : null),
  };
}
