import { BATCH_SEEDS, BATCH_TIMEOUT_MS, checkRandomGames } from "@/test/random-games.utils";
import { NO_EXPANSIONS } from "./hive.constants";
import { allMoves } from "./moves.utils";
import { applyMove, initialPosition, outcomeOf } from "./position.utils";

it("N2 applying a move never changes the given position", () => {
  let position = initialPosition();

  for (let i = 0; i < 60 && outcomeOf(position) === null; i++) {
    const moves = allMoves(position);
    const before = JSON.stringify(position);

    for (const move of moves) applyMove(position, move);

    expect(JSON.stringify(position)).toBe(before);
    position = applyMove(position, moves[(i * 7919) % moves.length] ?? ["x"]);
  }
});

it.each(BATCH_SEEDS)(
  "N3 random games keep every invariant and can be replayed (seed %i)",
  { timeout: BATCH_TIMEOUT_MS },
  (seed) => checkRandomGames(seed, { expansions: NO_EXPANSIONS, tiles: 22, climbers: "B" }),
);
