import { useMemo, useState } from "react";
import { NO_EXPANSIONS, WHITE } from "@/engine/hive.constants";
import type { Space, TileType } from "@/engine/hive.types";
import { selectionTakeable, selectionTargets } from "@/features/board/board-tap.utils";
import { type BoardView, useBoardView } from "@/features/board/board-view.hook";
import { panelView, type TrayItem } from "@/features/panel/panel-view.utils";
import { useViewport } from "@/hooks/viewport.hook";
import { type Attempt, pickTile, startAttempt, tapSpace } from "./exercise.utils";
import type { Exercise } from "./guide.types";

/** An exercise as it is shown, with its handlers. */
export interface TutorialState extends Attempt {
  /** View of the small board. */
  boardView: BoardView;
  /** Spaces the selected tile can go to. */
  targets: readonly Space[];
  /** Tiles the selected pillbug can take. */
  takeable: readonly Space[];
  /** White's tray, or null when the exercise does not need it. */
  tray: readonly TrayItem[] | null;
  /** Handles a tap on the board. */
  onTap: (space: Space) => void;
  /** Picks a tile from the tray, or puts it back. */
  onPick: (type: TileType) => void;
}

/** Plays one exercise. Has its own position and never touches the running game. */
export function useTutorial(exercise: Exercise, index: number): TutorialState {
  const [state, setState] = useState(() => ({ exercise, attempt: startAttempt(exercise) }));

  // A new exercise starts at once, without first drawing the old position again.
  if (state.exercise !== exercise) setState({ exercise, attempt: startAttempt(exercise) });

  const { attempt } = state;
  const { position, selection } = attempt;
  const occupied = useMemo(() => Object.keys(position.board), [position.board]);
  const setAttempt = (next: Attempt) => setState({ exercise, attempt: next });
  const { tray } = panelView(
    {
      position,
      expansions: NO_EXPANSIONS,
      outcome: null,
      resigned: null,
      names: ["White", "Black"],
      selection,
      notice: null,
    },
    WHITE,
  );

  return {
    ...attempt,
    boardView: useBoardView(occupied, index, useViewport()),
    targets: selectionTargets(position, selection),
    takeable: selectionTakeable(position, selection),
    tray: exercise.goal.tile === "tray" ? tray : null,
    onTap: (space) => setAttempt(tapSpace(exercise, attempt, space)),
    onPick: (type) => setAttempt(pickTile(attempt, type)),
  };
}
