import type { Point, Size } from "./board-view.utils";

/** Edges and size of an element on the screen. */
type ScreenRect = Pick<DOMRect, "left" | "top" | "right" | "width" | "height">;

/** True while the styles draw the app turned by 90°, on a touch device held upright. */
export function isAppSideways(): boolean {
  return getComputedStyle(document.body).getPropertyValue("--app-sideways").trim() === "1";
}

/** Size of the board area as the players see it. */
export function areaSize(rect: ScreenRect, isSideways: boolean): Size {
  return isSideways
    ? { width: rect.height, height: rect.width }
    : { width: rect.width, height: rect.height };
}

/**
 * Position of a screen point within the board area, measured from the corner that
 * is its top left for the players. `isTurned` means the board is upside down.
 */
export function areaPoint(
  event: { clientX: number; clientY: number },
  rect: ScreenRect,
  isSideways: boolean,
  isTurned: boolean,
): Point {
  const { width, height } = areaSize(rect, isSideways);
  const point = isSideways
    ? { x: event.clientY - rect.top, y: rect.right - event.clientX }
    : { x: event.clientX - rect.left, y: event.clientY - rect.top };

  return isTurned ? { x: width - point.x, y: height - point.y } : point;
}
