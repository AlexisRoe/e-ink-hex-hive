import { neighbors, parseSpace, toSpace } from "@/engine/hex.utils";
import type { Space } from "@/engine/hive.types";
import { SPACE_RADIUS } from "@/features/tiles/tile.constants";

/** Point in pixels or board units. */
export interface Point {
  /** Horizontal position. */
  x: number;
  /** Vertical position. */
  y: number;
}

/** Size of the board area in pixels. */
export interface Size {
  /** Width in pixels. */
  width: number;
  /** Height in pixels. */
  height: number;
}

/** What part of the endless board is shown: screen = board * scale + offset. */
export interface View extends Point {
  /** Pixels per board unit. */
  scale: number;
}

/** Largest zoom: a tile is about 128 pixels high. */
export const MAX_SCALE = 0.68;

/** Smallest zoom. */
export const MIN_SCALE = 0.15;

/** Zoom factor of one press on + or −, or one wheel step. */
export const ZOOM_STEP = 1.25;

/** Half the width of a space. */
const HALF_WIDTH = (SPACE_RADIUS * Math.sqrt(3)) / 2;

/** Vertical distance between two rows. */
const ROW_HEIGHT = SPACE_RADIUS * 1.5;

/** Keeps a zoom within its limits. */
export function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

/** Centre of a space in board units. */
export function spaceCenter(space: Space): Point {
  const [q, r] = parseSpace(space);

  return { x: HALF_WIDTH * (2 * q + r), y: ROW_HEIGHT * r };
}

/** Space that contains a point given in board units. */
export function spaceAt({ x, y }: Point): Space {
  const r = y / ROW_HEIGHT;
  const q = (x / HALF_WIDTH - r) / 2;
  const s = -q - r;
  const rounded = { q: Math.round(q), r: Math.round(r), s: Math.round(s) };
  const error = {
    q: Math.abs(rounded.q - q),
    r: Math.abs(rounded.r - r),
    s: Math.abs(rounded.s - s),
  };

  // The coordinate with the largest rounding error follows from the other two.
  if (error.q > error.r && error.q > error.s) rounded.q = -rounded.r - rounded.s;
  else if (error.r > error.s) rounded.r = -rounded.q - rounded.s;

  // Adding 0 turns -0 into 0.
  return toSpace(rounded.q + 0, rounded.r + 0);
}

/** Converts a screen point to board units. */
export function toBoard(view: View, { x, y }: Point): Point {
  return { x: (x - view.x) / view.scale, y: (y - view.y) / view.scale };
}

/** Left, right, top and bottom edge in board units. */
interface Bounds {
  /** Left edge. */
  left: number;
  /** Right edge. */
  right: number;
  /** Top edge. */
  top: number;
  /** Bottom edge. */
  bottom: number;
}

/**
 * Area that has to be visible for a hive: its tiles and one space around them,
 * which holds every space a tile can go to.
 */
function hiveBounds(occupied: readonly Space[]): Bounds {
  const centers = (occupied.length ? occupied.flatMap(neighbors) : [toSpace(0, 0)]).map(
    spaceCenter,
  );
  const columns = centers.map((center) => center.x);
  const rows = centers.map((center) => center.y);

  return {
    left: Math.min(...columns) - HALF_WIDTH,
    right: Math.max(...columns) + HALF_WIDTH,
    top: Math.min(...rows) - SPACE_RADIUS,
    bottom: Math.max(...rows) + SPACE_RADIUS,
  };
}

/** View with the whole hive centred and as large as allowed. */
export function fitView(occupied: readonly Space[], size: Size): View {
  const { left, right, top, bottom } = hiveBounds(occupied);
  const scale = clampScale(Math.min(size.width / (right - left), size.height / (bottom - top)));

  return {
    scale,
    x: size.width / 2 - ((left + right) / 2) * scale,
    y: size.height / 2 - ((top + bottom) / 2) * scale,
  };
}

/** True when the whole hive and the spaces around it are visible. */
export function showsHive(view: View, occupied: readonly Space[], size: Size): boolean {
  const { left, right, top, bottom } = hiveBounds(occupied);
  const topLeft = toBoard(view, { x: 0, y: 0 });
  const bottomRight = toBoard(view, { x: size.width, y: size.height });

  return left >= topLeft.x && top >= topLeft.y && right <= bottomRight.x && bottom <= bottomRight.y;
}

/** Zooms by `factor` while the board stays in place under `anchor`. */
export function zoomAt(view: View, factor: number, anchor: Point): View {
  const scale = clampScale(view.scale * factor);
  const fixed = toBoard(view, anchor);

  return { scale, x: anchor.x - fixed.x * scale, y: anchor.y - fixed.y * scale };
}

/** Centre of some points and their mean distance from it. */
function spread(points: readonly Point[]): { center: Point; distance: number } {
  const center = {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  };
  const distance =
    points.reduce((sum, { x, y }) => sum + Math.hypot(x - center.x, y - center.y), 0) /
    points.length;

  return { center, distance };
}

/** View after the pointers moved from `start` to `current`: pans with one or two, zooms with two. */
export function dragView(view: View, start: readonly Point[], current: readonly Point[]): View {
  const before = spread(start);
  const after = spread(current);
  const factor = before.distance > 0 ? after.distance / before.distance : 1;
  const zoomed = zoomAt(view, factor, before.center);

  return {
    scale: zoomed.scale,
    x: zoomed.x + after.center.x - before.center.x,
    y: zoomed.y + after.center.y - before.center.y,
  };
}
