import type { ReactNode } from "react";
import { TILE_NAMES, WHITE } from "@/engine/hive.constants";
import type { TileType } from "@/engine/hive.types";
import { TileIcon } from "@/features/tiles/tile.component";
import { Modal } from "./modal.component";

/** How each tile moves. */
const MOVEMENT: readonly (readonly [TileType, ReactNode])[] = [
  ["Q", "One space."],
  ["B", "One space, and can climb on top of tiles. A covered tile cannot move."],
  ["S", "Exactly three spaces around the edge."],
  ["G", "Jumps in a straight line over tiles to the first gap."],
  ["A", "Any distance around the edge."],
];

/** How each optional tile moves. */
const OPTIONAL_MOVEMENT: readonly (readonly [TileType, ReactNode])[] = [
  [
    "M",
    "Moves like any tile it touches at that moment, of either color. On top of the hive it moves like a beetle. Touching only a mosquito, it cannot move.",
  ],
  ["L", "Exactly three spaces: two across the top of the hive, then one down to an empty space."],
  [
    "P",
    "One space, or it stays and moves a tile next to it, of either color, to another empty space next to it.",
  ],
];

/** List of tiles with their picture, name and movement. */
function TileList({ tiles }: { tiles: readonly (readonly [TileType, ReactNode])[] }) {
  return (
    <dl className="insects">
      {tiles.map(([type, text]) => (
        <div key={type}>
          <TileIcon player={WHITE} type={type} />
          <dt>{TILE_NAMES[type]}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The rules and how to play in this app. */
export function RulesDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Rules" onClose={onClose} list>
      <div className="scroll">
        <p>
          You win when all six spaces around the opposing queen bee are filled, by tiles of either
          color. If both queens are surrounded at once, it is a draw.
        </p>
        <p>
          Each turn, place a tile from your tray or move one on the board. Tap a tile, then tap a
          dashed space.
        </p>
        <h3>Placing</h3>
        <p>
          New tiles must touch your own color and no enemy tile (the opening turn for each side is
          exempt). Your queen must be down by your fourth turn, and you cannot move anything until
          she is.
        </p>
        <h3>Moving</h3>
        <TileList tiles={MOVEMENT} />
        <p>
          The hive must stay in one piece, even while a tile is in the air. Tiles slide, so they
          cannot squeeze through a gap that is too narrow. If you have no legal move, you pass.
        </p>
        <h3>Optional insects</h3>
        <p>One of each per player, if switched on under Settings, Game.</p>
        <TileList tiles={OPTIONAL_MOVEMENT} />
        <p>
          A pillbug cannot take a tile from a stack, a tile that holds the hive together or the last
          tile played. A tile it has moved rests for the next turn. To use it, tap the pillbug, then
          a tile with a double arrow, then a dashed space.
        </p>
        <h3>Reading the board</h3>
        <p>
          A numbered badge marks a stack. Tap or hold it to see what is underneath. A gray ring
          marks the last tile played, and a gray dot shows where it came from. Drag with a mouse or
          two fingers to pan. Scroll or pinch to zoom.
        </p>
      </div>
      <div className="row">
        <button type="button" className="pri" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
