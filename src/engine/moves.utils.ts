import { neighbors } from "./hex.utils";
import { ORIGIN, SIDES, SPIDER_STEPS, TILE_TYPES } from "./hive.constants";
import type { BlockReason, Board, Move, Position, Space, TileType } from "./hive.types";
import {
  applyMove,
  heightAt,
  initialPosition,
  isConnected,
  liftTile,
  mustPlaceQueen,
  outcomeOf,
  topTile,
} from "./position.utils";

/** Item `index` of a ring of six, wrapping around at both ends. */
function ringItem(ring: readonly Space[], index: number): Space {
  return ring[(index + SIDES) % SIDES] as Space;
}

/** Spaces where the player to move can place a tile of `type`. */
export function placementTargets(position: Position, type: TileType): Space[] {
  const { board, reserves, turn } = position;

  if (!reserves[turn][type] || (mustPlaceQueen(position) && type !== "Q")) return [];

  const occupied = Object.keys(board);
  const [first] = occupied;

  if (first === undefined) return [ORIGIN];

  if (occupied.length === 1 && position.turnsTaken === 1) return [...neighbors(first)];

  const isOwn = (space: Space) => topTile(board, space)?.[0] === turn;
  const targets = new Set<Space>();

  for (const space of occupied.filter(isOwn)) {
    for (const candidate of neighbors(space)) {
      const touchesNoEnemy = neighbors(candidate).every((near) => !board[near] || isOwn(near));

      if (!board[candidate] && touchesNoEnemy) targets.add(candidate);
    }
  }

  return [...targets];
}

/**
 * Ground-level slides of one step. Exactly one of the two spaces bordering the
 * step must be filled: with two the gap is too narrow, with none the tile would
 * lose contact with the hive.
 */
function slideSteps(board: Board, from: Space): Space[] {
  const ring = neighbors(from);

  return ring.filter((to, i) => {
    const leftFilled = Boolean(board[ringItem(ring, i + 1)]);
    const rightFilled = Boolean(board[ringItem(ring, i - 1)]);

    return !board[to] && leftFilled !== rightFilled;
  });
}

/** One step of a beetle, which may climb. `board` is without the moving beetle. */
function beetleSteps(board: Board, from: Space): Space[] {
  const ring = neighbors(from);

  return ring.filter((to, i) => {
    const left = heightAt(board, ringItem(ring, i + 1));
    const right = heightAt(board, ringItem(ring, i - 1));
    const level = Math.max(heightAt(board, from), heightAt(board, to));
    const fitsThrough = Math.min(left, right) <= level;
    const staysInContact = level > 0 || left + right > 0;

    return fitsThrough && staysInContact;
  });
}

/** Straight jumps over one or more tiles to the first gap. */
function grasshopperJumps(board: Board, from: Space): Space[] {
  const landings: Space[] = [];

  for (let direction = 0; direction < SIDES; direction++) {
    let space = ringItem(neighbors(from), direction);

    if (!board[space]) continue;

    while (board[space]) space = ringItem(neighbors(space), direction);

    landings.push(space);
  }

  return landings;
}

/** Every space that can be reached by sliding any number of steps. */
function antSlides(board: Board, from: Space): Space[] {
  const reached = new Set([from]);
  const open = [from];

  for (let space = open.pop(); space !== undefined; space = open.pop()) {
    for (const next of slideSteps(board, space)) {
      if (!reached.has(next)) {
        reached.add(next);
        open.push(next);
      }
    }
  }

  reached.delete(from);

  return [...reached];
}

/** Spaces exactly three slides away, never visiting a space twice. */
function spiderSlides(board: Board, from: Space): Space[] {
  const landings = new Set<Space>();

  /** Extends `path` by every possible step until it is long enough. */
  const walk = (space: Space, path: readonly Space[]) => {
    for (const next of slideSteps(board, space)) {
      if (path.includes(next)) continue;

      if (path.length === SPIDER_STEPS) landings.add(next);
      else walk(next, [...path, next]);
    }
  };
  walk(from, [from]);

  return [...landings];
}

/** Reachable spaces per tile type, on the board without the moving tile. */
const STEPS_BY_TYPE: Readonly<Record<TileType, (board: Board, from: Space) => Space[]>> = {
  Q: slideSteps,
  B: beetleSteps,
  S: spiderSlides,
  G: grasshopperJumps,
  A: antSlides,
};

/** Why the top tile of `space` cannot move at all, or null. */
export function blockReason(position: Position, space: Space): BlockReason {
  const { board, reserves, turn } = position;
  const tile = topTile(board, space);

  if (!tile) return "empty";

  if (tile[0] !== turn) return "enemy";

  if (reserves[turn].Q > 0) return "queen";

  const isOnStack = heightAt(board, space) > 1;

  return !isOnStack && !isConnected(liftTile(board, space)) ? "pinned" : null;
}

/** Spaces the top tile of `from` can move to. */
export function moveTargets(position: Position, from: Space): Space[] {
  const tile = topTile(position.board, from);

  if (!tile || blockReason(position, from) !== null) return [];

  return STEPS_BY_TYPE[tile[1]](liftTile(position.board, from), from);
}

/** Every legal placement and move; empty means the player has to pass. */
export function allMoves(position: Position): Move[] {
  const placements = TILE_TYPES.flatMap((type) =>
    placementTargets(position, type).map((to): Move => ["p", type, to]),
  );
  const moves = Object.keys(position.board).flatMap((from) =>
    moveTargets(position, from).map((to): Move => ["m", from, to]),
  );

  return [...placements, ...moves];
}

/** True when the player to move has to pass. */
export function mustPass(position: Position): boolean {
  return (
    TILE_TYPES.every((type) => placementTargets(position, type).length === 0) &&
    Object.keys(position.board).every((from) => moveTargets(position, from).length === 0)
  );
}

/** True when the rules allow `move`. Does not look at whether the game is over. */
export function isLegal(position: Position, move: Move): boolean {
  if (move[0] === "x") return mustPass(position);

  if (move[0] === "p") return placementTargets(position, move[1]).includes(move[2]);

  return moveTargets(position, move[1]).includes(move[2]);
}

/** Position after a move list, and the moves that were accepted. */
export interface Replay {
  /** Position after the accepted moves. */
  position: Position;
  /** The moves up to the first illegal one or the end of the game. */
  moves: Move[];
}

/**
 * Plays a move list from the start. Stops before the first illegal move and
 * once the game is over, so an untrusted list always gives a valid position.
 */
export function replayMoves(moves: readonly Move[]): Replay {
  let position = initialPosition();
  const accepted: Move[] = [];

  for (const move of moves) {
    if (outcomeOf(position) !== null || !isLegal(position, move)) break;

    position = applyMove(position, move);
    accepted.push(move);
  }

  return { position, moves: accepted };
}
