import { BLACK, EXPANSION_TYPES, TURNS_PER_ROUND, WHITE } from "@/engine/hive.constants";
import type { Board, Expansions, LastMove, Position, Reserve, Tile } from "@/engine/hive.types";
import { initialPosition } from "@/engine/position.utils";
import type { Sketch } from "./guide.types";

/** Tile for a code such as "wQ". */
function parseTile(code: string): Tile {
  return [code[0] === "w" ? WHITE : BLACK, code[1] as Tile[1]];
}

/** What is left of `reserve` after the tiles of one player were placed. */
function remaining(reserve: Reserve, placed: readonly Tile[]): Reserve {
  const left = { ...reserve };

  for (const [, type] of placed) left[type] -= 1;

  return left;
}

/**
 * Position of a sketch with White to move. The reserves hold the tiles that are not in play;
 * an optional insect belongs to the game when it is on the board.
 */
export function sketchPosition(sketch: Sketch, last: LastMove | null = null): Position {
  const board: Board = Object.fromEntries(
    Object.entries(sketch).map(([space, stack]) => [space, stack.split(" ").map(parseTile)]),
  );
  const tiles = Object.values(board).flat();
  const expansions = Object.fromEntries(
    EXPANSION_TYPES.map((type) => [type, tiles.some((tile) => tile[1] === type)]),
  ) as Expansions;
  const start = initialPosition(expansions);

  return {
    board,
    reserves: [
      remaining(
        start.reserves[WHITE],
        tiles.filter(([player]) => player === WHITE),
      ),
      remaining(
        start.reserves[BLACK],
        tiles.filter(([player]) => player === BLACK),
      ),
    ],
    turn: WHITE,
    // Full rounds only, because White is to move.
    turnsTaken: Math.ceil(tiles.length / TURNS_PER_ROUND) * TURNS_PER_ROUND,
    last,
  };
}
