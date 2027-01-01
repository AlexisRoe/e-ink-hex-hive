import { neighbors } from "./hex.utils";
import {
  BLACK,
  NO_EXPANSIONS,
  QUEEN_DEADLINE_TURN,
  SIDES,
  STARTING_RESERVE,
  TURNS_PER_ROUND,
  WHITE,
} from "./hive.constants";
import type {
  Board,
  Expansions,
  Move,
  Outcome,
  Player,
  Position,
  Reserve,
  Space,
  Tile,
} from "./hive.types";

/** The other player. */
export function opponent(player: Player): Player {
  return player === WHITE ? BLACK : WHITE;
}

/** Tiles each player starts with; one of each chosen expansion tile. */
function startingReserve({ M, L, P }: Expansions): Reserve {
  return { ...STARTING_RESERVE, M: Number(M), L: Number(L), P: Number(P) };
}

/** Position before the first turn of a game with the given expansion tiles. */
export function initialPosition(expansions: Expansions = NO_EXPANSIONS): Position {
  const reserve = startingReserve(expansions);

  return {
    board: {},
    reserves: [reserve, reserve],
    turn: WHITE,
    turnsTaken: 0,
    last: null,
  };
}

/** Number of tiles on a space. */
export function heightAt(board: Board, space: Space): number {
  return board[space]?.length ?? 0;
}

/** Visible tile of a space, or undefined when it is empty. */
export function topTile(board: Board, space: Space): Tile | undefined {
  return board[space]?.at(-1);
}

/** Number of the current turn as the player to move counts it, starting at 1. */
export function ownTurnNumber(position: Position): number {
  return Math.floor(position.turnsTaken / TURNS_PER_ROUND) + 1;
}

/** True when the player to move has to place the queen now. */
export function mustPlaceQueen(position: Position): boolean {
  return ownTurnNumber(position) >= QUEEN_DEADLINE_TURN && position.reserves[position.turn].Q > 0;
}

/** The board without the top tile of `space`. */
export function liftTile(board: Board, space: Space): Board {
  const { [space]: stack = [], ...rest } = board;

  return stack.length > 1 ? { ...rest, [space]: stack.slice(0, -1) } : rest;
}

/** True when all tiles form one hive. */
export function isConnected(board: Board): boolean {
  const spaces = Object.keys(board);
  const [start] = spaces;

  if (start === undefined) return true;

  const reached = new Set([start]);
  const open = [start];

  for (let space = open.pop(); space !== undefined; space = open.pop()) {
    for (const neighbor of neighbors(space)) {
      if (board[neighbor] && !reached.has(neighbor)) {
        reached.add(neighbor);
        open.push(neighbor);
      }
    }
  }

  return reached.size === spaces.length;
}

/** The reserves after `player` took one tile of `type` from theirs. */
function takeFromReserve(
  reserves: Position["reserves"],
  player: Player,
  type: keyof Reserve,
): Position["reserves"] {
  const reserve = { ...reserves[player], [type]: reserves[player][type] - 1 };

  return player === WHITE ? [reserve, reserves[BLACK]] : [reserves[WHITE], reserve];
}

/** The board with `tile` on top of `space`. */
function dropTile(board: Board, space: Space, tile: Tile): Board {
  return { ...board, [space]: [...(board[space] ?? []), tile] };
}

/** The position after `move`, which must be legal: this function does not check it. */
export function applyMove(position: Position, move: Move): Position {
  const { board, reserves, turn } = position;
  const next = { turn: opponent(turn), turnsTaken: position.turnsTaken + 1 };

  if (move[0] === "x") return { ...next, board, reserves, last: null };

  const [kind, , to] = move;

  if (kind === "p") {
    return {
      ...next,
      board: dropTile(board, to, [turn, move[1]]),
      reserves: takeFromReserve(reserves, turn, move[1]),
      last: { from: null, to },
    };
  }

  const from = move[1];
  const tile = topTile(board, from);

  if (!tile) throw new Error(`No tile to move at ${from}`);

  return {
    ...next,
    board: dropTile(liftTile(board, from), to, tile),
    reserves,
    last: { from, to },
  };
}

/** Filled spaces around a player's queen, or null while she is not placed. */
export function queenNeighbors(position: Position, player: Player): number | null {
  for (const [space, stack] of Object.entries(position.board)) {
    if (stack.some(([owner, type]) => owner === player && type === "Q")) {
      return neighbors(space).filter((neighbor) => position.board[neighbor]).length;
    }
  }

  return null;
}

/** Winner or draw by surrounded queens, or null while play continues. */
export function outcomeOf(position: Position): Outcome | null {
  const whiteLost = queenNeighbors(position, WHITE) === SIDES;
  const blackLost = queenNeighbors(position, BLACK) === SIDES;

  if (whiteLost && blackLost) return "draw";

  if (whiteLost) return BLACK;

  return blackLost ? WHITE : null;
}
