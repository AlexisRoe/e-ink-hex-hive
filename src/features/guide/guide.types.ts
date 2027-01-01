import type { LastMove, Space } from "@/engine/hive.types";
import type { Selection } from "@/features/board/board-tap.utils";

/**
 * Tiles of an example position by space, bottom to top: color and type, e.g. "wQ" for
 * White's queen or "bA wB" for a white beetle on a black ant.
 */
export type Sketch = Readonly<Record<Space, string>>;

/** A small board in the guide. White is to move; legal spaces come from the rules engine. */
export interface Picture {
  /** Description for screen readers. */
  alt: string;
  /** Line below the picture. */
  caption?: string;
  /** Tiles in play. */
  board: Sketch;
  /** Tile whose legal spaces are shown. */
  selection?: Selection;
  /** Last tile played. */
  last?: LastMove;
  /** Spaces the selected tile cannot go to, or tiles that cannot move: marked with a cross. */
  crossed?: readonly Space[];
  /** One way the selected tile can take, from its space to a legal one: drawn as an arrow. */
  path?: readonly Space[];
}

/** One page of the guide. */
export interface GuidePage {
  /** Unique name. */
  id: string;
  /** Heading. */
  title: string;
  /** Belongs to the optional insects. */
  isOptional?: boolean;
  /** One or two pictures. */
  pictures: readonly Picture[];
  /** Paragraphs. */
  text: readonly string[];
  /** Exercise that fits the page. */
  exercise?: ExerciseId;
}

/** Name of an exercise. */
export type ExerciseId =
  | "place"
  | "queen"
  | "beetle"
  | "spider"
  | "grasshopper"
  | "ant"
  | "win"
  | "mosquito"
  | "ladybug"
  | "pillbug";

/** What the player has to do in an exercise. */
export interface Goal {
  /** Space of the tile to use, or "tray" to place one. */
  tile: Space | "tray";
  /** Space of the tile that the pillbug on `tile` has to take. */
  takes?: Space;
  /** Spaces that solve the exercise; every legal one when missing. */
  spaces?: readonly Space[];
}

/** One step of the tutorial: White plays a single turn. */
export interface Exercise {
  /** Unique name. */
  id: ExerciseId;
  /** Heading. */
  title: string;
  /** Belongs to the optional insects. */
  isOptional?: boolean;
  /** Tiles in play. */
  board: Sketch;
  /** What to do, in one sentence. */
  instruction: string;
  /** When the exercise is solved. */
  goal: Goal;
  /** Why the selected tile cannot go to a space. */
  illegal: string;
  /** Why a legal move does not solve the exercise; only when there is such a move. */
  missed?: string;
  /** Confirmation. */
  done: string;
}
