import { memo } from "react";
import { BLACK } from "@/engine/hive.constants";
import type { Player, Position, Space, TileType } from "@/engine/hive.types";
import { TileFace } from "@/features/tiles/tile.component";
import { INK, PAPER } from "@/styles/theme.constants";
import { spaceCenter } from "./board-view.utils";

/** `transform` that moves the origin to the centre of a space. */
export function atSpace(space: Space): string {
  const { x, y } = spaceCenter(space);

  return `translate(${x.toFixed(2)} ${y.toFixed(2)})`;
}

/** Props of {@link BoardTile}; all plain values, so `memo` compares by content. */
interface BoardTileProps {
  /** Space of the stack. */
  space: Space;
  /** Owner of the top tile. */
  player: Player;
  /** Type of the top tile. */
  type: TileType;
  /** Number of tiles on the space. */
  height: number;
  /** Last tile played. */
  isLast: boolean;
  /** Selected tile. */
  isSelected: boolean;
  /** Draw the tile upside down. */
  flip: boolean;
}

/** Top tile of one space. Repaints only when it changes. */
const BoardTile = memo(function BoardTile({ space, height, ...face }: BoardTileProps) {
  return (
    <g transform={atSpace(space)} data-space={space}>
      <TileFace {...face} height={height} />
    </g>
  );
});

/** Props of {@link BoardTiles}. */
interface BoardTilesProps {
  /** Current position. */
  position: Position;
  /** Space of the selected tile, or null. */
  selected: Space | null;
  /** Draw Black's tiles upside down. */
  flipBlack: boolean;
}

/** The visible tile of every space. */
export function BoardTiles({ position, selected, flipBlack }: BoardTilesProps) {
  return Object.entries(position.board).map(([space, stack]) => {
    const top = stack.at(-1);

    if (!top) return null;

    return (
      <BoardTile
        key={space}
        space={space}
        player={top[0]}
        type={top[1]}
        height={stack.length}
        isLast={position.last?.to === space}
        isSelected={selected === space}
        flip={flipBlack && top[0] === BLACK}
      />
    );
  });
}

/** Number of tiles on each stack, drawn above all tiles so no neighbour covers it. */
export function StackBadges({ board }: { board: Position["board"] }) {
  return Object.entries(board)
    .filter(([, stack]) => stack.length > 1)
    .map(([space, stack]) => (
      <g key={space} transform={atSpace(space)}>
        <g transform="translate(54 -58)">
          <rect x={-28} y={-28} width={56} height={56} fill={PAPER} stroke={INK} strokeWidth={6} />
          <text className="badge" textAnchor="middle" dominantBaseline="central" fill={INK}>
            {stack.length}
          </text>
        </g>
      </g>
    ));
}
