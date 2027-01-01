import type { Space } from "./hive.types";

/** Axial offsets of the six neighbours; consecutive entries border each other. */
const DIRECTIONS: readonly (readonly [number, number])[] = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

/** Neighbours already computed, by space. */
const neighborCache = new Map<Space, readonly Space[]>();

/** Column and row of a space. */
export function parseSpace(space: Space): [number, number] {
  const [q = 0, r = 0] = space.split(",").map(Number);

  return [q, r];
}

/** Space at column `q` and row `r`. */
export function toSpace(q: number, r: number): Space {
  return `${q},${r}`;
}

/** The six neighbours of a space, in the order of the directions. */
export function neighbors(space: Space): readonly Space[] {
  const cached = neighborCache.get(space);

  if (cached) return cached;

  const [q, r] = parseSpace(space);
  const result = DIRECTIONS.map(([dq, dr]) => toSpace(q + dq, r + dr));
  neighborCache.set(space, result);

  return result;
}
