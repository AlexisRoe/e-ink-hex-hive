import { BLACK } from "@/engine/hive.constants";
import type { Player } from "@/engine/hive.types";
import { hexagonPoints } from "@/features/tiles/hexagon.utils";
import { INK, TILE_BLACK, TILE_WHITE } from "@/styles/theme.constants";

/** Small hexagon in a player's colour, next to the name. */
export function Chip({ player }: { player: Player }) {
  return (
    <svg className="chip" width={24} height={24} viewBox="-12 -12 24 24" aria-hidden="true">
      <polygon
        points={hexagonPoints(10)}
        fill={player === BLACK ? TILE_BLACK : TILE_WHITE}
        stroke={INK}
        strokeWidth={2}
      />
    </svg>
  );
}

/** Two circling arrows of the button that turns a dialog to the other player. */
export function TurnIcon() {
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M20 3.5v5.5h-5.5M4 20.5v-5.5h5.5M4.6 9.5a8 8 0 0 1 13.2-3L20 9M19.4 14.5a8 8 0 0 1-13.2 3L4 15"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
