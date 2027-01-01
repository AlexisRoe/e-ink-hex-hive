/** Player colour: 0 is White, 1 is Black. */
export type Player = 0 | 1;

/** Tile code: queen bee, beetle, spider, grasshopper, soldier ant. */
export type TileType = "Q" | "B" | "S" | "G" | "A";

/** Axial coordinates of a space, written as "q,r". */
export type Space = string;

/** One tile: its owner and its type. */
export type Tile = readonly [Player, TileType];

/** Stacks of tiles by space, bottom to top. Empty spaces have no entry. */
export type Board = Readonly<Record<Space, readonly Tile[]>>;

/** Tiles of one player that are not placed yet, by type. */
export type Reserve = Readonly<Record<TileType, number>>;

/** Where the last tile came from (null when placed) and where it went. */
export interface LastMove {
  /** Space the tile left, or null for a placement. */
  from: Space | null;
  /** Space the tile went to. */
  to: Space;
}

/** Everything the rules need to know. Positions are never modified. */
export interface Position {
  /** Tiles in play. */
  board: Board;
  /** Tiles still in hand: White, Black. */
  reserves: readonly [Reserve, Reserve];
  /** Player to move. */
  turn: Player;
  /** Turns taken so far by both players, passes included. */
  turnsTaken: number;
  /** Last tile played, for display only; null at the start and after a pass. */
  last: LastMove | null;
}

/** Places a tile from the reserve. */
export type PlaceMove = readonly ["p", TileType, Space];

/** Moves the top tile of a space. */
export type SlideMove = readonly ["m", Space, Space];

/** Passes the turn; only allowed without any other legal move. */
export type PassMove = readonly ["x"];

/** One turn, in the compact form used in storage. */
export type Move = PlaceMove | SlideMove | PassMove;

/** Winner of a finished game, or a draw. */
export type Outcome = Player | "draw";

/** Why a tile cannot move; null when none of these reasons apply. */
export type BlockReason = "empty" | "enemy" | "queen" | "pinned" | null;
