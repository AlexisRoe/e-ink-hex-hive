import { BLACK, TILE_NAMES } from "@/engine/hive.constants";
import type { Move, Position, Space, TileType } from "@/engine/hive.types";
import { applyMove, topTile } from "@/engine/position.utils";
import { decideTap, type Selection, selectionHint } from "@/features/board/board-tap.utils";
import type { Exercise, Goal } from "./guide.types";
import { sketchPosition } from "./sketch.utils";

/** State of an exercise. */
export interface Attempt {
  /** Current position; changes only when the exercise is solved. */
  position: Position;
  /** Tile the player picked up, or null. */
  selection: Selection | null;
  /** What to do next, why a tap was wrong, or the confirmation; "" at the start. */
  feedback: string;
  /** The player made the right move. */
  isSolved: boolean;
}

/** An exercise before the first tap. */
export function startAttempt(exercise: Exercise): Attempt {
  return {
    position: sketchPosition(exercise.board),
    selection: null,
    feedback: "",
    isSolved: false,
  };
}

/** True when `move` is what the exercise asks for. */
export function meetsGoal({ tile, takes, spaces }: Goal, move: Move): boolean {
  if (move[0] === "x") return false;

  const [kind, source, to] = move;
  const isRightTile = kind === "p" ? tile === "tray" : source === (takes ?? tile);

  return isRightTile && (!spaces || spaces.includes(to));
}

/** True when `selection` starts with the tile the exercise is about. */
function isGoalTile({ tile }: Goal, selection: Selection): boolean {
  if (selection.kind === "tray") return tile === "tray";

  return tile === (selection.kind === "taken" ? selection.by : selection.from);
}

/** Says which tile to use. */
function tileHint({ goal }: Exercise, { board }: Position): string {
  if (goal.tile === "tray") return "Pick a tile from your tray first.";

  const type = topTile(board, goal.tile)?.[1];

  return type ? `Use your ${TILE_NAMES[type].toLowerCase()} here: tap it first.` : "";
}

/** The attempt with another selection and the hint for it. */
function select(attempt: Attempt, selection: Selection | null): Attempt {
  const feedback = selection ? `${selectionHint(attempt.position, selection)}.` : "";

  return { ...attempt, selection, feedback };
}

/** Result of picking a tile from the tray; a second tap puts it back, as in the game. */
export function pickTile(attempt: Attempt, type: TileType): Attempt {
  if (attempt.isSolved) return attempt;

  const isPicked = attempt.selection?.kind === "tray" && attempt.selection.type === type;

  return select(attempt, isPicked ? null : { kind: "tray", type });
}

/** Result of a tap that selected nothing and has no explanation from the game. */
function explainMiss(exercise: Exercise, attempt: Attempt, space: Space): Attempt {
  const { position, selection } = attempt;

  if (selection?.kind === "board" && selection.from === space) return select(attempt, null);

  // Unlike in the game the tile stays selected, so the right spaces can still be seen.
  if (selection) return { ...attempt, feedback: exercise.illegal };

  return {
    ...attempt,
    feedback:
      topTile(position.board, space)?.[0] === BLACK
        ? "This is a black tile. You play White."
        : tileHint(exercise, position),
  };
}

/** Result of a tap on the board, decided by the same rules as in the game. */
export function tapSpace(exercise: Exercise, attempt: Attempt, space: Space): Attempt {
  if (attempt.isSolved) return attempt;

  const { position } = attempt;
  const { move, selection, notice } = decideTap(position, attempt.selection, space);

  if (move) {
    return meetsGoal(exercise.goal, move)
      ? {
          position: applyMove(position, move),
          selection: null,
          feedback: exercise.done,
          isSolved: true,
        }
      : { ...attempt, feedback: exercise.missed ?? exercise.illegal };
  }

  if (notice) return { ...attempt, selection, feedback: `${notice}.` };

  if (!selection) return explainMiss(exercise, attempt, space);

  return isGoalTile(exercise.goal, selection)
    ? select(attempt, selection)
    : { ...attempt, selection: null, feedback: tileHint(exercise, position) };
}
