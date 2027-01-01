import { NO_EXPANSIONS } from "./hive.constants";
import type { Expansions, Move, Position } from "./hive.types";
import { allMoves } from "./moves.utils";
import { applyMove, initialPosition } from "./position.utils";

/** Move sequences at depths 1 to 5, as published for the Mzinga engine. */
const EXPECTED_COUNTS = [4, 96, 1440, 21600, 516240];

/** The same with expansion tiles; depth 5 is the first at which an ability can be used. */
const EXPANSION_COUNTS: readonly (readonly [Partial<Expansions>, readonly number[]])[] = [
  [{ M: true }, [5, 150, 2610, 45414, 1252800]],
  [{ L: true }, [5, 150, 2610, 45414, 1252800]],
  [{ P: true }, [5, 150, 2610, 45414, 1255932]],
  [{ M: true, L: true }, [6, 216, 4320, 86400, 2725920]],
  [{ M: true, P: true }, [6, 216, 4320, 86400]],
  [{ L: true, P: true }, [6, 216, 4320, 86400]],
  [{ M: true, L: true, P: true }, [7, 294, 6678, 151686]],
];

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

it.each(EXPANSION_COUNTS)(
  "N4 counts every move sequence with %j",
  { timeout: 60_000 },
  (tiles, counts) => {
    const start = initialPosition({ ...NO_EXPANSIONS, ...tiles });

    expect(counts.map((_, i) => countSequences(start, i + 1))).toEqual(counts);
  },
);
