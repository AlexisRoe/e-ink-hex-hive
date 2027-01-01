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
