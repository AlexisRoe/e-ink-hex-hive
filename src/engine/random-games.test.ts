import { NO_EXPANSIONS } from "./hive.constants";
import type { Expansions, Move } from "./hive.types";
import { allMoves, isLegal, mustPass, replayMoves } from "./moves.utils";
import { applyMove, initialPosition, isConnected, outcomeOf } from "./position.utils";

const GAMES = 150;
const MAX_TURNS = 200;
const BASE_TILES = 22;
const ALL_TILES = 28;
const ALL_EXPANSIONS: Expansions = { M: true, L: true, P: true };

/** Small deterministic generator, so a failure can be repeated. */
function seededRandom(seed: number): () => number {
  let state = seed;

  return () => {
    state = (state * 48271) % 2147483647;

    return state / 2147483647;
  };
}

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

/** Plays random games and checks every position; `climbers` are the types allowed on top. */
function checkRandomGames(expansions: Expansions, tiles: number, climbers: string) {
  const random = seededRandom(1);

  for (let game = 0; game < GAMES; game++) {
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

it("N3 random games keep every invariant and can be replayed", { timeout: 60_000 }, () => {
  checkRandomGames(NO_EXPANSIONS, BASE_TILES, "B");
});

it("N5 random games with all expansions keep every invariant", { timeout: 60_000 }, () => {
  checkRandomGames(ALL_EXPANSIONS, ALL_TILES, "BM");
});
