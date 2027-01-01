import { type RefObject, useCallback, useLayoutEffect, useRef, useState } from "react";
import type { Space } from "@/engine/hive.types";
import { areaSize, isAppSideways } from "./board-area.utils";
import {
  fitView,
  MAX_SCALE,
  MIN_SCALE,
  type Size,
  showsHive,
  spaceCenter,
  type View,
  ZOOM_STEP,
  zoomAt,
} from "./board-view.utils";

/** Size assumed until the board area has been measured. */
const FALLBACK_SIZE: Size = { width: 800, height: 600 };

/** Measured size of an element, as the players see it. */
function measure(element: Element | null): Size {
  const rect = element?.getBoundingClientRect();

  return rect?.width && rect.height ? areaSize(rect, isAppSideways()) : FALLBACK_SIZE;
}

/** The visible part of the board and the actions that change it. */
export interface BoardView {
  /** Goes on the board area. */
  areaRef: RefObject<SVGSVGElement | null>;
  /** Current view. */
  view: View;
  /** False at the largest zoom. */
  canZoomIn: boolean;
  /** False at the smallest zoom. */
  canZoomOut: boolean;
  /** Zooms in one step. */
  zoomIn: () => void;
  /** Zooms out one step. */
  zoomOut: () => void;
  /** Shows the whole hive and follows it again. */
  center: () => void;
  /** True when a space is drawn in the upper half of the board area. */
  isInUpperHalf: (space: Space) => boolean;
  /** Sets a view chosen by panning or zooming by hand. */
  setManualView: (view: View) => void;
}

/**
 * Keeps the whole hive in view. The view only changes when the hive grows out
 * of it, so most turns repaint nothing but the tiles. After panning or zooming
 * by hand it stays put until the board is centred, the window is resized or a
 * new game starts.
 */
export function useBoardView(
  occupied: readonly Space[],
  gameId: number,
  layoutKey: number,
): BoardView {
  const areaRef = useRef<SVGSVGElement>(null);
  const isManual = useRef(false);
  const [view, setView] = useState<View>(() => fitView(occupied, FALLBACK_SIZE));
  const occupiedKey = occupied.join(" ");

  const center = useCallback(() => {
    isManual.current = false;
    setView(fitView(occupied, measure(areaRef.current)));
  }, [occupied]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: fit again only for a new game or size
  useLayoutEffect(center, [gameId, layoutKey]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the key stands for the occupied spaces
  useLayoutEffect(() => {
    if (isManual.current) return;

    const size = measure(areaRef.current);
    setView((current) => (showsHive(current, occupied, size) ? current : fitView(occupied, size)));
  }, [occupiedKey]);

  const setManualView = useCallback((next: View) => {
    isManual.current = true;
    setView(next);
  }, []);

  /** Zooms around the middle of the board area. */
  const zoomBy = (factor: number) => {
    const { width, height } = measure(areaRef.current);
    setManualView(zoomAt(view, factor, { x: width / 2, y: height / 2 }));
  };

  return {
    areaRef,
    view,
    canZoomIn: view.scale < MAX_SCALE,
    canZoomOut: view.scale > MIN_SCALE,
    zoomIn: () => zoomBy(ZOOM_STEP),
    zoomOut: () => zoomBy(1 / ZOOM_STEP),
    center,
    isInUpperHalf: (space) =>
      spaceCenter(space).y * view.scale + view.y < measure(areaRef.current).height / 2,
    setManualView,
  };
}
