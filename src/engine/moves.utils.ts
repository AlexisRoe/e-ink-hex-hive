import { neighbors } from "./hex.utils";
import { NO_EXPANSIONS, ORIGIN, SIDES, SPIDER_STEPS, TILE_TYPES } from "./hive.constants";
import type {
  BlockReason,
  Board,
  Expansions,
  Move,
  Position,
  Space,
  TakeBlockReason,
  TileType,
} from "./hive.types";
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

/** Two steps on top of the hive, then one down to a space other than the start. */
function ladybugWalks(board: Board, from: Space): Space[] {
  const climbs = (space: Space) => beetleSteps(board, space).filter((to) => board[to]);
  const descents = (space: Space) =>
    beetleSteps(board, space).filter((to) => !board[to] && to !== from);

  return [...new Set(climbs(from).flatMap(climbs).flatMap(descents))];
}

/** True when the top tile of a neighbouring space has this type. */
function touchesType(board: Board, space: Space, type: TileType): boolean {
  return neighbors(space).some((near) => topTile(board, near)?.[1] === type);
}

/** Moves of every type the mosquito touches; those of a beetle while it is on the hive. */
function mosquitoSteps(board: Board, from: Space): Space[] {
  if (board[from]) return beetleSteps(board, from);

  const copied = TILE_TYPES.filter((type) => type !== "M" && touchesType(board, from, type));

  return [...new Set(copied.flatMap((type) => STEPS_BY_TYPE[type](board, from)))];
}

/** Reachable spaces per tile type, on the board without the moving tile. */
const STEPS_BY_TYPE: Readonly<Record<TileType, (board: Board, from: Space) => Space[]>> = {
  Q: slideSteps,
  B: beetleSteps,
  S: spiderSlides,
  G: grasshopperJumps,
  A: antSlides,
  M: mosquitoSteps,
  L: ladybugWalks,
  P: slideSteps,
};

/** True when the top tile of `space` was played last turn, so nothing may move it now. */
function isResting(position: Position, space: Space): boolean {
  return position.last?.to === space;
}

/** Why the top tile of `space` cannot move at all, or null. */
export function blockReason(position: Position, space: Space): BlockReason {
  const { board, reserves, turn } = position;
  const tile = topTile(board, space);

  if (!tile) return "empty";

  if (tile[0] !== turn) return "enemy";

  if (reserves[turn].Q > 0) return "queen";

  // Only the opponent's pillbug can have moved a tile of the player on turn.
  if (isResting(position, space)) return "resting";

  const isOnStack = heightAt(board, space) > 1;

  return !isOnStack && !isConnected(liftTile(board, space)) ? "pinned" : null;
}

/** Spaces the top tile of `from` can move to by itself. */
export function moveTargets(position: Position, from: Space): Space[] {
  const tile = topTile(position.board, from);

  if (!tile || blockReason(position, from) !== null) return [];

  return STEPS_BY_TYPE[tile[1]](liftTile(position.board, from), from);
}

/** True when the player on turn can use the ability of a pillbug from `space`. */
export function hasAbility(position: Position, space: Space): boolean {
  const { board } = position;
  const type = topTile(board, space)?.[1];
  const isAble = type === "P" || (type === "M" && touchesType(board, space, "P"));

  if (!isAble || heightAt(board, space) > 1) return false;

  const reason = blockReason(position, space);

  return reason === null || reason === "pinned";
}

/** Empty spaces around `by` where a tile lifted from `from` can be put down. */
function putDownSpaces(lifted: Board, by: Space, from: Space): Space[] {
  return beetleSteps(lifted, by).filter((to) => !lifted[to] && to !== from);
}

/** Why the ability of a pillbug on `by` cannot take the tile on the neighbouring `from`, or null. */
export function takeBlockReason(position: Position, by: Space, from: Space): TakeBlockReason {
  const { board } = position;

  if (heightAt(board, from) > 1) return "stacked";

  if (isResting(position, from)) return "resting";

  const lifted = liftTile(board, from);

  if (!isConnected(lifted)) return "pinned";

  if (!beetleSteps(lifted, from).includes(by)) return "gap";

  return putDownSpaces(lifted, by, from).length ? null : "noSpace";
}

/** Tiles next to `by` that the pillbug, or a mosquito copying one, can take from there. */
export function takeableTiles(position: Position, by: Space): Space[] {
  if (!hasAbility(position, by)) return [];

  return neighbors(by).filter(
    (from) => position.board[from] && takeBlockReason(position, by, from) === null,
  );
}

/** Spaces where the pillbug on `by` can put down the tile on `from`. */
export function takeTargets(position: Position, by: Space, from: Space): Space[] {
  if (!takeableTiles(position, by).includes(from)) return [];

  return putDownSpaces(liftTile(position.board, from), by, from);
}

/** Spaces the top tile of `from` can go to, by itself or by an ability next to it. */
function allTargets(position: Position, from: Space): Space[] {
  const taken = neighbors(from).flatMap((by) => takeTargets(position, by, from));

  return [...new Set([...moveTargets(position, from), ...taken])];
}

/** Every legal placement and move; empty means the player has to pass. */
export function allMoves(position: Position): Move[] {
  const placements = TILE_TYPES.flatMap((type) =>
    placementTargets(position, type).map((to): Move => ["p", type, to]),
  );
  const moves = Object.keys(position.board).flatMap((from) =>
    allTargets(position, from).map((to): Move => ["m", from, to]),
  );

  return [...placements, ...moves];
}

/** True when the player to move has to pass. */
export function mustPass(position: Position): boolean {
  return (
    TILE_TYPES.every((type) => placementTargets(position, type).length === 0) &&
    Object.keys(position.board).every((from) => allTargets(position, from).length === 0)
  );
}

/** True when the rules allow `move`. Does not look at whether the game is over. */
export function isLegal(position: Position, move: Move): boolean {
  if (move[0] === "x") return mustPass(position);

  if (move[0] === "p") return placementTargets(position, move[1]).includes(move[2]);

  return allTargets(position, move[1]).includes(move[2]);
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
 * `expansions` must be those the game was started with.
 */
export function replayMoves(
  moves: readonly Move[],
  expansions: Expansions = NO_EXPANSIONS,
): Replay {
  let position = initialPosition(expansions);
  const accepted: Move[] = [];

  for (const move of moves) {
    if (outcomeOf(position) !== null || !isLegal(position, move)) break;

    position = applyMove(position, move);
    accepted.push(move);
  }

  return { position, moves: accepted };
}
