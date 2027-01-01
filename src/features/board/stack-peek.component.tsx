import { Button } from "e-ink-ui-lib";
import { TILE_NAMES, WHITE } from "@/engine/hive.constants";
import type { Tile } from "@/engine/hive.types";
import { TileIcon } from "@/features/tiles/tile.component";

/** Props of {@link StackPeek}. */
interface StackPeekProps {
  /** Tiles of the stack, bottom to top. */
  stack: readonly Tile[];
  /** Show the list at the bottom, because the stack is in the upper half. */
  atBottom: boolean;
  /** Turn the list to Black. */
  flip: boolean;
  /** Closes the list. */
  onClose: () => void;
}

/** Contents of a stack, in a corner away from it. */
export function StackPeek({ stack, atBottom, flip, onClose }: StackPeekProps) {
  const className = ["peek", atBottom && "bottom", flip && "flip"].filter(Boolean).join(" ");

  return (
    <section className={className} aria-label="Stack">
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
      <Button.Outlined fullWidth onClick={onClose}>
        Close
      </Button.Outlined>
    </section>
  );
}
