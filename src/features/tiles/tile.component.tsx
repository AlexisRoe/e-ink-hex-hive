import { BLACK } from "@/engine/hive.constants";
import type { Player, TileType } from "@/engine/hive.types";
import { MARK, TILE_BLACK, TILE_BLACK_RIM, TILE_WHITE } from "@/styles/theme.constants";
import { hexagonPoints } from "./hexagon.utils";
import { Insect } from "./insect.component";
import {
  LAST_RING_WIDTH,
  RIM_WIDTH,
  RING_RADIUS,
  SELECTED_RING_WIDTH,
  STACK_LINE_RADIUS,
  TILE_RADIUS,
} from "./tile.constants";

/** Props of {@link TileFace}. */
interface TileFaceProps {
  /** Owner of the tile. */
  player: Player;
  /** Tile type. */
  type: TileType;
  /** Number of tiles on the space; stacks get an inner line. */
  height?: number;
  /** Mark as the last tile played. */
  isLast?: boolean;
  /** Mark as selected. */
  isSelected?: boolean;
  /** Draw the insect upside down. */
  flip?: boolean;
}

/** A tile around the origin in board units: rim, marks and insect. */
export function TileFace({
  player,
  type,
  height = 1,
  isLast = false,
  isSelected = false,
  flip = false,
}: TileFaceProps) {
  const isBlack = player === BLACK;
  const ground = isBlack ? TILE_BLACK : TILE_WHITE;
  const ink = isBlack ? TILE_WHITE : TILE_BLACK;

  return (
    <g strokeLinejoin="miter" fill="none">
      <polygon
        points={hexagonPoints(TILE_RADIUS - RIM_WIDTH / 2)}
        fill={ground}
        stroke={isBlack ? TILE_BLACK_RIM : TILE_BLACK}
        strokeWidth={RIM_WIDTH}
      />
      {height > 1 && (
        <polygon points={hexagonPoints(STACK_LINE_RADIUS)} stroke={ink} strokeWidth={4} />
      )}
      {isLast && (
        <polygon
          data-testid="last-tile"
          points={hexagonPoints(RING_RADIUS)}
          stroke={MARK}
          strokeWidth={LAST_RING_WIDTH}
        />
      )}
      {isSelected && (
        <polygon
          data-testid="selected-tile"
          points={hexagonPoints(RING_RADIUS)}
          stroke={ink}
          strokeWidth={SELECTED_RING_WIDTH}
        />
      )}
      <g transform={flip ? "rotate(180)" : undefined}>
        <Insect type={type} ink={ink} ground={ground} />
      </g>
    </g>
  );
}

/** A tile as a stand-alone picture, e.g. in a tray or a list. */
export function TileIcon({ player, type }: { player: Player; type: TileType }) {
  return (
    <svg className="tile-icon" viewBox="-87 -100 174 200" aria-hidden="true">
      <TileFace player={player} type={type} />
    </svg>
  );
}
