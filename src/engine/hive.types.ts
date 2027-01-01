/** Player colour: 0 is White, 1 is Black. */
export type Player = 0 | 1;

/** Tile code of the base game: queen bee, beetle, spider, grasshopper, soldier ant. */
type BaseType = "Q" | "B" | "S" | "G" | "A";

/** Tile code of an optional expansion: mosquito, ladybug, pillbug. */
export type ExpansionType = "M" | "L" | "P";

/** Code of any tile. */
export type TileType = BaseType | ExpansionType;

/** Which expansion tiles a game is played with. */
export type Expansions = Readonly<Record<ExpansionType, boolean>>;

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
  /** Last tile played, which rests for one turn; null at the start and after a pass. */
  last: LastMove | null;
}

/** Places a tile from the reserve. */
export type PlaceMove = readonly ["p", TileType, Space];

/** Moves the top tile of a space, by itself or by the ability of a pillbug next to it. */
export type SlideMove = readonly ["m", Space, Space];

/** Passes the turn; only allowed without any other legal move. */
export type PassMove = readonly ["x"];

/** One turn, in the compact form used in storage. */
export type Move = PlaceMove | SlideMove | PassMove;

/** Winner of a finished game, or a draw. */
export type Outcome = Player | "draw";

/** Why a tile cannot move; null when none of these reasons apply. */
export type BlockReason = "empty" | "enemy" | "queen" | "resting" | "pinned" | null;

/** Why a pillbug cannot take the tile next to it; null when it can. */
export type TakeBlockReason = "stacked" | "resting" | "pinned" | "gap" | "noSpace" | null;
