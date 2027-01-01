import { SIDES } from "@/engine/hive.constants";

/** Decimals kept in point lists, to keep the markup short. */
const DECIMALS = 2;

/** `points` attribute of an upright hexagon around the origin with corner distance `radius`. */
export function hexagonPoints(radius: number): string {
  return Array.from({ length: SIDES }, (_, corner) => {
    const angle = (Math.PI / 3) * corner - Math.PI / 2;

    return `${(radius * Math.cos(angle)).toFixed(DECIMALS)},${(radius * Math.sin(angle)).toFixed(DECIMALS)}`;
  }).join(" ");
}
