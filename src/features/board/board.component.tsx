import type { RefObject } from "react";
import type { BoardBackground } from "@/config/app.config";
import type { Position, Space } from "@/engine/hive.types";
import { topTile } from "@/engine/position.utils";
import { hexagonPoints } from "@/features/tiles/hexagon.utils";
import { RING_RADIUS, TARGET_RADIUS } from "@/features/tiles/tile.constants";
import { INK, MARK, TILE_BLACK, TILE_WHITE } from "@/styles/theme.constants";
import { BoardBackdrop, Clearing } from "./board-background.component";
import { useBoardGestures } from "./board-gestures.hook";
import { atSpace, BoardTiles, StackBadges, TakeMarks } from "./board-tiles.component";
import type { View } from "./board-view.utils";

/** Props of {@link Hive}. */
interface HiveProps {
  /** Current position. */
  position: Position;
  /** Space of the selected tile, or null. */
  selected: Space | null;
  /** Spaces the selected tile can go to. */
  targets: readonly Space[];
  /** Tiles the selected pillbug can take. */
  takeable: readonly Space[];
  /** Draw Black's tiles upside down. */
  flipBlack: boolean;
}

/** Props of {@link Board}. */
interface BoardProps extends HiveProps {
  /** Goes on the board area. */
  areaRef: RefObject<SVGSVGElement | null>;
  /** Visible part of the board. */
  view: View;
  /** Pattern behind the hive. */
  background: BoardBackground;
  /** Called with the new view while panning or zooming. */
  onView: (view: View) => void;
  /** A space was tapped. */
  onTap: (space: Space) => void;
  /** A space is being held. */
  onHold: (space: Space) => void;
  /** The whole board is upside down, in a dialog turned to Black. */
  isTurned?: boolean;
}

/** Dashed outline of a space the selected tile can go to. */
function Target({ position, space }: { position: Position; space: Space }) {
  const covered = topTile(position.board, space);
  const coveredInk = covered?.[0] ? TILE_WHITE : TILE_BLACK;

  return (
    <polygon
      data-target={space}
      transform={atSpace(space)}
      points={hexagonPoints(covered ? RING_RADIUS : TARGET_RADIUS)}
      fill="none"
      stroke={covered ? coveredInk : INK}
      strokeWidth={covered ? 9 : 7}
      strokeDasharray="17 13"
    />
  );
}

/** Tiles, last-move marks and targets in board units; also used for the pictures of the guide. */
export function Hive({ position, selected, targets, takeable, flipBlack }: HiveProps) {
  const origin = position.last?.from;

  return (
    <>
      <BoardTiles position={position} selected={selected} flipBlack={flipBlack} />
      {origin && !position.board[origin] && (
        <circle data-testid="last-origin" transform={atSpace(origin)} r={17} fill={MARK} />
      )}
      {targets.map((space) => (
        <Target key={space} position={position} space={space} />
      ))}
      <StackBadges board={position.board} />
      <TakeMarks spaces={takeable} />
    </>
  );
}

/** The endless board with its background; taps, panning and zooming are reported. */
export function Board({
  areaRef,
  view,
  position,
  selected,
  targets,
  takeable,
  flipBlack,
  background,
  onView,
  onTap,
  onHold,
  isTurned = false,
}: BoardProps) {
  const handlers = useBoardGestures({ areaRef, view, onView, onTap, onHold, isTurned });

  return (
    <svg ref={areaRef} className="board" role="img" aria-label="Hive board" {...handlers}>
      <BoardBackdrop background={background} view={view} />
      <g data-testid="view" transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>
        {background !== "plain" && <Clearing board={position.board} />}
        <Hive
          position={position}
          selected={selected}
          targets={targets}
          takeable={takeable}
          flipBlack={flipBlack}
        />
      </g>
    </svg>
  );
}
