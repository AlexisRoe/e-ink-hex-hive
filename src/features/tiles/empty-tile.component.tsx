import { SOFT } from "@/styles/theme.constants";
import { hexagonPoints } from "./hexagon.utils";
import { TARGET_RADIUS } from "./tile.constants";

/** Dotted outline where the tray has no tile of a type left. */
export function EmptyTile() {
  return (
    <svg className="tile-icon" viewBox="-87 -100 174 200" aria-hidden="true">
      <polygon
        points={hexagonPoints(TARGET_RADIUS)}
        fill="none"
        stroke={SOFT}
        strokeWidth={8}
        strokeDasharray="10 9"
      />
    </svg>
  );
}
