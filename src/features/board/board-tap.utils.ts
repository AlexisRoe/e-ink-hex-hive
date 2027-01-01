import { neighbors } from "@/engine/hex.utils";
import type { Move, Position, Space, TakeBlockReason, TileType } from "@/engine/hive.types";
import {
  blockReason,
  hasAbility,
  moveTargets,
  placementTargets,
  takeableTiles,
  takeBlockReason,
  takeTargets,
} from "@/engine/moves.utils";
import { heightAt, topTile } from "@/engine/position.utils";

/** What the player picked up: a tile in the tray, one on the board, or one taken by a pillbug. */
export type Selection =
  | { kind: "tray"; type: TileType }
  | {
      kind: "board";
      /** Space of the tile. */
      from: Space;
    }
  | {
      kind: "taken";
      /** Space of the pillbug, or of the mosquito copying one. */
      by: Space;
      /** Space of the tile it takes. */
      from: Space;
    };

/** Space of the selected tile on the board, or null. */
export function selectedSpace(selection: Selection | null): Space | null {
  return selection === null || selection.kind === "tray" ? null : selection.from;
}

/** Spaces that finish the turn when they are tapped. */
export function selectionTargets(position: Position, selection: Selection | null): Space[] {
  if (!selection) return [];

  if (selection.kind === "tray") return placementTargets(position, selection.type);

  if (selection.kind === "board") return moveTargets(position, selection.from);

  const { by, from } = selection;
  // A mosquito may also be able to climb onto the tile it takes; that space stays a target.
  const climbs = moveTargets(position, by).filter((to) => to === from);

  return [...takeTargets(position, by, from), ...climbs];
}

/** Tiles the selected pillbug can take. */
export function selectionTakeable(position: Position, selection: Selection | null): Space[] {
  return selection?.kind === "board" ? takeableTiles(position, selection.from) : [];
}

/** Status text that says what to tap next. */
export function selectionHint(position: Position, selection: Selection): string {
  if (selection.kind === "tray") return "Tap a dashed space to place it";

  if (selection.kind === "taken") {
    return selectionTargets(position, selection).includes(selection.from)
      ? "Tap a space, or the tile again to climb"
      : "Tap a dashed space to put it down";
  }

  if (selectionTakeable(position, selection).length === 0) {
    return "Tap a dashed space to move there";
  }

  return selectionTargets(position, selection).length
    ? "Tap a space, or arrows to take a tile"
    : "Tap arrows to take a tile";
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
  resting: "Just moved by a pillbug: it rests now",
  pinned: "Pinned: moving it would split the hive",
} as const;

/** Hint for an enemy tile the selected pillbug cannot take. */
const TAKE_NOTICES: Readonly<Record<Exclude<TakeBlockReason, null>, string>> = {
  stacked: "A tile in a stack cannot be taken",
  resting: "Just played: it cannot be taken now",
  pinned: "Taking this tile would split the hive",
  gap: "The gap between the stacks is too narrow",
  noSpace: "No space to put this tile down",
};

/** Hint for a tile that is free but enclosed. */
const NO_SPACE_NOTICE = "This tile has no space to move to";

/** Result of a tap that changes nothing. */
const NOTHING: TapResult = { selection: null, notice: null, peek: null };

/** Result of a tap that plays `move`. */
const played = (move: Move): TapResult => ({ ...NOTHING, move });

/** Result of tapping a dashed space, or null when `space` is not one. */
function finishMove(position: Position, selection: Selection, space: Space): TapResult | null {
  if (!selectionTargets(position, selection).includes(space)) return null;

  // With both marks the first tap takes the tile; a second one climbs onto it.
  if (selectionTakeable(position, selection).includes(space)) return null;

  if (selection.kind === "tray") return played(["p", selection.type, space]);

  const isClimb = selection.kind === "taken" && selection.from === space;

  return played(["m", isClimb ? selection.by : selection.from, space]);
}

/**
 * Result of a tap on a tile next to the selected pillbug: takes the tile, or says why an
 * enemy tile cannot be taken. Null when the tap has nothing to do with the ability.
 */
function tapNeighbor(position: Position, by: Space, space: Space): TapResult | null {
  const { board, turn } = position;

  if (!hasAbility(position, by) || !neighbors(by).includes(space)) return null;

  const tile = topTile(board, space);

  if (!tile) return null;

  const reason = takeBlockReason(position, by, space);

  if (reason === null) return { ...NOTHING, selection: { kind: "taken", by, from: space } };

  // An own tile that cannot be taken is selected as usual.
  if (tile[0] === turn) return null;

  return {
    selection: { kind: "board", from: by },
    notice: TAKE_NOTICES[reason],
    peek: heightAt(board, space) > 1 ? space : null,
  };
}

/** Result of a tap on a tile without regard to an earlier selection. */
function selectTile(position: Position, space: Space): TapResult {
  const peek = heightAt(position.board, space) > 1 ? space : null;
  const reason = blockReason(position, space);

  if (reason === "empty" || reason === "enemy") return { ...NOTHING, peek };

  const selection: Selection = { kind: "board", from: space };
  const isUsable =
    moveTargets(position, space).length > 0 || takeableTiles(position, space).length > 0;

  if (isUsable) return { ...NOTHING, peek, selection };

  return { ...NOTHING, peek, notice: reason ? BLOCK_NOTICES[reason] : NO_SPACE_NOTICE };
}

/** Decides what a tap on `space` does for the player on turn. */
export function decideTap(
  position: Position,
  selection: Selection | null,
  space: Space,
): TapResult {
  if (selection) {
    const finished = finishMove(position, selection, space);

    if (finished) return finished;
  }

  // Putting a taken tile back returns to the pillbug.
  if (selection?.kind === "taken" && (space === selection.from || space === selection.by)) {
    return { ...NOTHING, selection: { kind: "board", from: selection.by } };
  }

  if (selection?.kind === "board") {
    if (selection.from === space) return NOTHING;

    const taken = tapNeighbor(position, selection.from, space);

    if (taken) return taken;
  }

  return selectTile(position, space);
}
