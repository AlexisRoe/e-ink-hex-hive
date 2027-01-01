import { TILE_NAMES, WHITE } from "@/engine/hive.constants";
import type { Tile } from "@/engine/hive.types";
import { TileIcon } from "@/features/tiles/tile.component";

/** Props of {@link StackPeek}. */
interface StackPeekProps {
  /** Tiles of the stack, bottom to top. */
  stack: readonly Tile[];
  /** Turn the list to Black. */
  flip: boolean;
  /** Closes the list. */
  onClose: () => void;
}

/** Contents of a stack, in the corner next to the player on turn. */
export function StackPeek({ stack, flip, onClose }: StackPeekProps) {
  return (
    <section className={flip ? "peek flip" : "peek"} aria-label="Stack">
      <h2>Stack, top first</h2>
      <ol>
        {stack
          .map(([player, type], level) => ({ player, type, level }))
          .reverse()
          .map(({ player, type, level }) => (
            <li key={level}>
              <TileIcon player={player} type={type} />
              {player === WHITE ? "White" : "Black"} {TILE_NAMES[type].toLowerCase()}
            </li>
          ))}
      </ol>
      <button type="button" onClick={onClose}>
        Close
      </button>
    </section>
  );
}
