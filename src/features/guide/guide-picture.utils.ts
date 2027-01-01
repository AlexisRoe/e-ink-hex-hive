import type { Space } from "@/engine/hive.types";
import { type Point, spaceCenter } from "@/features/board/board-view.utils";
import { SPACE_RADIUS } from "@/features/tiles/tile.constants";

/** Smallest visible area in board units, so a small hive is not drawn with huge tiles. */
const MIN_AREA = { width: 760, height: 560 };

/** The same for one of two pictures side by side, which then also have the same scale. */
const MIN_HALF_AREA = { width: 550, height: 470 };

/** Distance from the centre of a tile at which an arrow starts, just outside the tile. */
const ARROW_START = 92;

/** `viewBox` that shows all `spaces`, centred; `isHalf` for one of two pictures. */
export function pictureViewBox(spaces: readonly Space[], isHalf: boolean): string {
  const minArea = isHalf ? MIN_HALF_AREA : MIN_AREA;
  const centers = spaces.map(spaceCenter);
  const columns = centers.map(({ x }) => x);
  const rows = centers.map(({ y }) => y);
  const left = Math.min(...columns) - SPACE_RADIUS;
  const right = Math.max(...columns) + SPACE_RADIUS;
  const top = Math.min(...rows) - SPACE_RADIUS;
  const bottom = Math.max(...rows) + SPACE_RADIUS;
  const width = Math.max(right - left, minArea.width);
  const height = Math.max(bottom - top, minArea.height);

  return [(left + right - width) / 2, (top + bottom - height) / 2, width, height]
    .map(Math.round)
    .join(" ");
}

/** An arrow along some spaces. */
export interface Arrow {
  /** `points` attribute of its line. */
  points: string;
  /** Where the tip is. */
  tip: Point;
  /** Direction of the tip in degrees. */
  angle: number;
}

/** Arrow from the edge of the first space through the centres of the others. */
export function arrowAlong(path: readonly Space[]): Arrow | null {
  const centers = path.map(spaceCenter);
  const [start, second] = centers;
  const [beforeTip, tip] = centers.slice(-2);

  if (!start || !second || !beforeTip || !tip) return null;

  const share = ARROW_START / Math.hypot(second.x - start.x, second.y - start.y);
  const edge = {
    x: start.x + (second.x - start.x) * share,
    y: start.y + (second.y - start.y) * share,
  };

  return {
    points: [edge, ...centers.slice(1)]
      .map(({ x, y }) => `${Math.round(x)},${Math.round(y)}`)
      .join(" "),
    tip,
    angle: (Math.atan2(tip.y - beforeTip.y, tip.x - beforeTip.x) * 180) / Math.PI,
  };
}
