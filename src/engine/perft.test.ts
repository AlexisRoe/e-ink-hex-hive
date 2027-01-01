import type { Move, Position } from "./hive.types";
import { allMoves } from "./moves.utils";
import { applyMove, initialPosition } from "./position.utils";

/** Move sequences at depths 1 to 5, as published for the Mzinga engine. */
const EXPECTED_COUNTS = [4, 96, 1440, 21600, 516240];

/** Legal moves with the queen barred on each player's first turn (tournament rule). */
function generate(position: Position): readonly Move[] {
  const moves = allMoves(position).filter((move) => position.turnsTaken >= 2 || move[1] !== "Q");

  return moves.length ? moves : [["x"]];
}

function countSequences(position: Position, depth: number): number {
  const moves = generate(position);

  if (depth === 1) return moves.length;

  return moves.reduce((sum, move) => sum + countSequences(applyMove(position, move), depth - 1), 0);
}

it("N1 counts every move sequence from the opening", { timeout: 60_000 }, () => {
  expect(EXPECTED_COUNTS.map((_, i) => countSequences(initialPosition(), i + 1))).toEqual(
    EXPECTED_COUNTS,
  );
});
