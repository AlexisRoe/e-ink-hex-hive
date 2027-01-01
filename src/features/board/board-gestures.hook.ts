import { type PointerEvent, type RefObject, useEffect, useRef } from "react";
import { HOLD_MS, PAN_FRAME_MS, TAP_TOLERANCE_PX } from "@/config/app.config";
import type { Space } from "@/engine/hive.types";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import {
  dragView,
  type Point,
  spaceAt,
  toBoard,
  type View,
  ZOOM_STEP,
  zoomAt,
} from "./board-view.utils";

/** Input of {@link useBoardGestures}. */
interface GestureOptions {
  /** The board area. */
  areaRef: RefObject<SVGSVGElement | null>;
  /** Current view. */
  view: View;
  /** Called with the new view while panning or zooming. */
  onView: (view: View) => void;
  /** A space was tapped. */
  onTap: (space: Space) => void;
  /** A space is being held. */
  onHold: (space: Space) => void;
  /** The board is shown upside down, in a dialog turned to Black. */
  isTurned: boolean;
}

/** Pointer handlers for the board area. */
interface GestureHandlers {
  /** Starts a tap, hold or drag. */
  onPointerDown: (event: PointerEvent<SVGSVGElement>) => void;
  /** Pans or zooms. */
  onPointerMove: (event: PointerEvent<SVGSVGElement>) => void;
  /** Ends a tap or drag. */
  onPointerUp: (event: PointerEvent<SVGSVGElement>) => void;
  /** Drops the gesture. */
  onPointerCancel: (event: PointerEvent<SVGSVGElement>) => void;
}

/** State of the running gesture. */
interface Gesture {
  /** Current pointer positions by pointer id. */
  pointers: Map<number, Point>;
  /** Pointer positions when the gesture, or its number of pointers, last changed. */
  start: Point[];
  /** View at that moment. */
  startView: View;
  /** The gesture can still become a tap. */
  isTap: boolean;
  /** Time of the last redraw. */
  drawnAt: number;
}

/**
 * Taps, holds, panning and zooming on the board. A finger or pen taps; panning
 * takes a mouse or two fingers, so a shaky tap never moves the board. Redraws
 * while panning are throttled for e-ink.
 */
export function useBoardGestures({
  areaRef,
  view,
  onView,
  onTap,
  onHold,
  isTurned,
}: GestureOptions): GestureHandlers {
  const gesture = useRef<Gesture>({
    pointers: new Map(),
    start: [],
    startView: view,
    isTap: false,
    drawnAt: 0,
  });
  const holdTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** Position of an event within the board area, measured from the corner that is its top left. */
  const pointOf = (event: { clientX: number; clientY: number }): Point => {
    const rect = areaRef.current?.getBoundingClientRect();

    if (!rect) return { x: event.clientX, y: event.clientY };

    return isTurned
      ? { x: rect.right - event.clientX, y: rect.bottom - event.clientY }
      : { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  /** Measures the next movement from the current pointers and view. */
  const restart = () => {
    gesture.current.start = [...gesture.current.pointers.values()];
    gesture.current.startView = view;
  };

  /** Shows the view for the current pointer positions. */
  const drag = () => {
    const { start, startView, pointers } = gesture.current;
    onView(dragView(startView, start, [...pointers.values()]));
  };

  const onWheel = useStableCallback((event: WheelEvent) => {
    event.preventDefault();
    onView(zoomAt(view, event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP, pointOf(event)));
  });

  // React listens to wheel events passively, which would not allow preventDefault.
  useEffect(() => {
    const area = areaRef.current;
    area?.addEventListener("wheel", onWheel, { passive: false });

    return () => area?.removeEventListener("wheel", onWheel);
  }, [areaRef, onWheel]);

  useEffect(() => () => clearTimeout(holdTimer.current), []);

  /** Removes a pointer and measures the remaining ones afresh. */
  const release = (event: PointerEvent) => {
    clearTimeout(holdTimer.current);
    gesture.current.pointers.delete(event.pointerId);
    restart();
  };

  return {
    onPointerDown: (event) => {
      const { current } = gesture;
      const point = pointOf(event);
      clearTimeout(holdTimer.current);
      current.pointers.set(event.pointerId, point);
      current.isTap = current.pointers.size === 1;
      restart();

      if (current.isTap) {
        holdTimer.current = setTimeout(() => {
          current.isTap = false;
          onHold(spaceAt(toBoard(view, point)));
        }, HOLD_MS);
      }

      // Last, because the browser throws if the pointer is already gone.
      event.currentTarget.setPointerCapture(event.pointerId);
    },

    onPointerMove: (event) => {
      const { current } = gesture;

      if (!current.pointers.has(event.pointerId)) return;

      const point = pointOf(event);
      const [start] = current.start;
      current.pointers.set(event.pointerId, point);

      if (current.isTap) {
        const distance = start ? Math.hypot(point.x - start.x, point.y - start.y) : 0;

        if (distance <= TAP_TOLERANCE_PX) return;

        current.isTap = false;
        clearTimeout(holdTimer.current);
      }

      const canPan = event.pointerType === "mouse" || current.pointers.size > 1;

      if (canPan && event.timeStamp - current.drawnAt >= PAN_FRAME_MS) {
        current.drawnAt = event.timeStamp;
        drag();
      }
    },

    onPointerUp: (event) => {
      const { current } = gesture;

      if (!current.pointers.has(event.pointerId)) return;

      const isDrag = event.pointerType === "mouse" || current.pointers.size > 1;

      if (current.isTap) onTap(spaceAt(toBoard(view, pointOf(event))));
      else if (isDrag) drag();

      current.isTap = false;
      release(event);
    },

    onPointerCancel: (event) => {
      gesture.current.isTap = false;
      release(event);
    },
  };
}
