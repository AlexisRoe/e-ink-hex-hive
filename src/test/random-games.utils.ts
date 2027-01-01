import type { Expansions, Move } from "@/engine/hive.types";
import { allMoves, isLegal, mustPass, replayMoves } from "@/engine/moves.utils";
import { applyMove, initialPosition, isConnected, outcomeOf } from "@/engine/position.utils";

const GAMES_PER_BATCH = 30;
const MAX_TURNS = 200;

/** One seed per batch: 150 games in total, each batch with its own time limit. */
export const BATCH_SEEDS = [1, 2, 3, 4, 5];

/** Time limit of a batch; generous, because other programs may slow the tests down. */
export const BATCH_TIMEOUT_MS = 60_000;

/** What a set of random games is played with. */
export interface RandomGameRules {
  /** Optional tiles in the game. */
  expansions: Expansions;
  /** Number of tiles of both players. */
  tiles: number;
  /** Types allowed on top of a stack. */
  climbers: string;
}

/** Small deterministic generator, so a failure can be repeated. */
function seededRandom(seed: number): () => number {
  let state = seed;

  return () => {
    state = (state * 48271) % 2147483647;

    return state / 2147483647;
  };
}

/** Plays one batch of random games and checks every position. */
export function checkRandomGames(seed: number, { expansions, tiles, climbers }: RandomGameRules) {
  const random = seededRandom(seed);

  for (let game = 0; game < GAMES_PER_BATCH; game++) {
    let position = initialPosition(expansions);
    const played: Move[] = [];

    for (let i = 0; i < MAX_TURNS && outcomeOf(position) === null; i++) {
      const moves = allMoves(position);
      const move = moves[Math.floor(random() * moves.length)] ?? (["x"] as const);

      if (mustPass(position) !== (moves.length === 0) || !isLegal(position, move)) {
        expect.unreachable("legality checks disagree");
      }

      position = applyMove(position, move);
      played.push(move);

      const stacks = Object.values(position.board);
      const inPlay = stacks.reduce((sum, stack) => sum + stack.length, 0);
      const inHand = position.reserves.flatMap((reserve) => Object.values(reserve));
      const isSound =
        isConnected(position.board) &&
        stacks.every((stack) => stack.slice(1).every(([, type]) => climbers.includes(type))) &&
        inHand.every((count) => count >= 0) &&
        inPlay + inHand.reduce((sum, count) => sum + count, 0) === tiles &&
        (position.turnsTaken < 8 || position.reserves.every((reserve) => reserve.Q === 0));

      if (!isSound) expect.unreachable(`invariant broken after ${JSON.stringify(played)}`);
    }

    if (game % 10 === 0)
      expect(replayMoves(played, expansions)).toEqual({ position, moves: played });
  }
}
