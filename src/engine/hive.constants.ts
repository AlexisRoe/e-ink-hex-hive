import type { Player, Reserve, TileType } from "./hive.types";

/** The player who starts. */
export const WHITE: Player = 0;

/** The player who moves second. */
export const BLACK: Player = 1;

/** Tile types in tray order. */
export const TILE_TYPES: readonly TileType[] = ["Q", "B", "S", "G", "A"];

/** Tiles each player starts with (11 in total). */
export const STARTING_RESERVE: Reserve = { Q: 1, B: 2, S: 2, G: 3, A: 3 };

/** Display name per tile type. */
export const TILE_NAMES: Readonly<Record<TileType, string>> = {
  Q: "Queen bee",
  B: "Beetle",
  S: "Spider",
  G: "Grasshopper",
  A: "Soldier ant",
};

/** Number of sides, and so of neighbours, of a space. */
export const SIDES = 6;

/** A player's own turn by which the queen must be placed. */
export const QUEEN_DEADLINE_TURN = 4;

/** Steps a spider takes, no more and no fewer. */
export const SPIDER_STEPS = 3;

/** Turns in one round (one per player). */
export const TURNS_PER_ROUND = 2;

/** Space of the very first tile. */
export const ORIGIN = "0,0";
