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
        <dl className="insects">
          {MOVEMENT.map(([type, text]) => (
            <div key={type}>
              <TileIcon player={WHITE} type={type} />
              <dt>{TILE_NAMES[type]}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <p>
          The hive must stay in one piece, even while a tile is in the air. Tiles slide, so they
          cannot squeeze through a gap that is too narrow. If you have no legal move, you pass.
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
