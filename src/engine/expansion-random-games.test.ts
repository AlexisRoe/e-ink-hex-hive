import { BATCH_SEEDS, BATCH_TIMEOUT_MS, checkRandomGames } from "@/test/random-games.utils";

const ALL_EXPANSIONS = { M: true, L: true, P: true };

it.each(BATCH_SEEDS)(
  "N5 random games with all expansions keep every invariant (seed %i)",
  { timeout: BATCH_TIMEOUT_MS },
  (seed) => checkRandomGames(seed, { expansions: ALL_EXPANSIONS, tiles: 28, climbers: "BM" }),
);
