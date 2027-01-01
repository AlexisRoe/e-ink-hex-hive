import type { Move, Position, Space, TileType } from "@/engine/hive.types";
import { blockReason, moveTargets, placementTargets } from "@/engine/moves.utils";
import { heightAt } from "@/engine/position.utils";

/** What the player picked up: a tile in the tray or one on the board. */
export type Selection =
  | { kind: "tray"; type: TileType }
  | {
      kind: "board";
      /** Space of the tile. */
      from: Space;
    };

/** Spaces the selected tile can go to. */
export function selectionTargets(position: Position, selection: Selection | null): Space[] {
  if (!selection) return [];

  return selection.kind === "tray"
    ? placementTargets(position, selection.type)
    : moveTargets(position, selection.from);
}

/** What a tap on the board does. */
export interface TapResult {
  /** Move to play, if the tap finished one. */
  move?: Move;
  /** New selection. */
  selection: Selection | null;
  /** Hint for the player on turn, or null. */
  notice: string | null;
  /** Stack whose contents to show, or null. */
  peek: Space | null;
}

/** Hint for tiles that cannot be selected. */
const BLOCK_NOTICES = {
  queen: "Place your queen before you move tiles",
  pinned: "Pinned: moving it would split the hive",
} as const;

/** Hint for a tile that is free but enclosed. */
const NO_SPACE_NOTICE = "This tile has no space to move to";

/** Result of a tap that plays `move`. */
const played = (move: Move): TapResult => ({ move, selection: null, notice: null, peek: null });

/** Decides what a tap on `space` does for the player on turn. */
export function decideTap(
  position: Position,
  selection: Selection | null,
  space: Space,
): TapResult {
  if (selection && selectionTargets(position, selection).includes(space)) {
    return played(
      selection.kind === "tray" ? ["p", selection.type, space] : ["m", selection.from, space],
    );
  }

  const nothing: TapResult = { selection: null, notice: null, peek: null };

  if (selection?.kind === "board" && selection.from === space) return nothing;

  const peek = heightAt(position.board, space) > 1 ? space : null;
  const reason = blockReason(position, space);

  if (reason === "empty" || reason === "enemy") return { ...nothing, peek };

  if (reason !== null) return { ...nothing, peek, notice: BLOCK_NOTICES[reason] };

  if (moveTargets(position, space).length === 0) {
    return { ...nothing, peek, notice: NO_SPACE_NOTICE };
  }

  return { ...nothing, peek, selection: { kind: "board", from: space } };
}
