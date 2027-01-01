import { BLACK, EXPANSION_TYPES, TILE_TYPES, WHITE } from "@/engine/hive.constants";
import type { Expansions, Move, Outcome, Player, Space, TileType } from "@/engine/hive.types";
import { STORED_NAME_MAX_LENGTH, STORED_TURNS_MAX } from "./storage.constants";

/** A parsed JSON object whose fields are not checked yet. */
type JsonObject = Record<string, unknown>;

/** Matches a space such as "-2,1", without leading zeros or "-0". */
const SPACE_PATTERN = /^(0|-?[1-9]\d?),(0|-?[1-9]\d?)$/;

/** True for a plain object. */
export function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True for an integer in [min, max]. */
export function isInt(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

/** True for a finite number. */
export function isNum(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** True for a string of at most `max` characters. */
export function isStr(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max;
}

/** True for a tuple of two values that pass `isItem`. */
export function isPair<T>(value: unknown, isItem: (item: unknown) => item is T): value is [T, T] {
  return Array.isArray(value) && value.length === 2 && isItem(value[0]) && isItem(value[1]);
}

/** Stored choice of expansion tiles; everything that is missing or invalid is off. */
export function sanitizeExpansions(value: unknown): Expansions {
  const { M, L, P } = isObject(value) ? value : {};

  return { M: M === true, L: L === true, P: P === true };
}

/** True when every expansion tile is clearly on or off. */
export function isExpansions(value: unknown): value is Expansions {
  return isObject(value) && EXPANSION_TYPES.every((type) => typeof value[type] === "boolean");
}

/** True for a player name of a sane length. */
export const isName = (name: unknown): name is string => isStr(name, STORED_NAME_MAX_LENGTH);

/** True for White or Black. */
export const isPlayer = (value: unknown): value is Player => value === WHITE || value === BLACK;

/** True for a winner or a draw. */
export const isOutcome = (value: unknown): value is Outcome => value === "draw" || isPlayer(value);

/** True for a turn or round count. */
export const isTurnCount = (value: unknown): value is number => isInt(value, 0, STORED_TURNS_MAX);

/** True for well-formed coordinates. */
export const isSpace = (value: unknown): value is Space =>
  typeof value === "string" && SPACE_PATTERN.test(value);

/** True for a known tile code. */
const isTileType = (value: unknown): value is TileType => TILE_TYPES.some((type) => type === value);

/** True for a well-formed move. Whether it is legal is decided by replaying the game. */
export function isMove(value: unknown): value is Move {
  if (!Array.isArray(value)) return false;

  const [kind, what, to] = value;

  if (kind === "x") return value.length === 1;

  if (value.length !== 3 || !isSpace(to)) return false;

  return (kind === "p" && isTileType(what)) || (kind === "m" && isSpace(what));
}

/** True for a list of well-formed moves. */
export const isMoveList = (value: unknown): value is Move[] =>
  Array.isArray(value) && value.length <= STORED_TURNS_MAX && value.every(isMove);
