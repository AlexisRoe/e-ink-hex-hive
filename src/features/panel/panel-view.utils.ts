import { EXPANSION_TYPES, SIDES, TILE_TYPES } from "@/engine/hive.constants";
import type { Expansions, Outcome, Player, Position, TileType } from "@/engine/hive.types";
import { mustPass, placementTargets } from "@/engine/moves.utils";
import { mustPlaceQueen, opponent, queenNeighbors } from "@/engine/position.utils";
import { type Selection, selectionHint } from "@/features/board/board-tap.utils";
import {
  type ChessClock,
  formatTimeLeft,
  timedOutPlayer,
  timeLeft,
} from "@/stores/chess-clock.utils";

/** One place in a player's tray. */
export interface TrayItem {
  /** Tile type. */
  type: TileType;
  /** Tiles left. */
  count: number;
  /** The player can place this tile now. */
  isPlayable: boolean;
  /** The player picked this tile. */
  isSelected: boolean;
}

/** What a player's panel shows. */
export interface PanelView {
  /** The panel is highlighted: the player is on turn, or has won. */
  isActive: boolean;
  /** Status text. */
  message: string;
  /** Filled spaces around the queen, e.g. "Queen 3/6", or "". */
  queen: string;
  /** Time left on the chess clock, e.g. "12 min", or "" without a clock. */
  time: string;
  /** Show the Pass button. */
  canPass: boolean;
  /** Tray content. */
  tray: TrayItem[];
}

/** Everything a panel depends on. */
export interface PanelInput {
  /** Current position. */
  position: Position;
  /** Optional tiles of the game. */
  expansions: Expansions;
  /** Result, or null while the game runs. */
  outcome: Outcome | null;
  /** Player who resigned, or null. */
  resigned: Player | null;
  /** Chess clock of the game, if it has one. */
  clock?: ChessClock | undefined;
  /** Player names: White, Black. */
  names: readonly [string, string];
  /** Selected tile of the player on turn. */
  selection: Selection | null;
  /** Hint after a tap that did nothing, or null. */
  notice: string | null;
}

/** Status text of a finished game. */
function endMessage({ outcome, resigned, clock, names }: PanelInput, player: Player): string {
  if (outcome === "draw") return "Draw. Both queens are surrounded.";

  if (resigned !== null) {
    return resigned === player ? "You resigned." : `You win! ${names[resigned]} resigned.`;
  }

  const late = timedOutPlayer(clock);

  if (late !== null) {
    return late === player
      ? "You lose. Your time is up."
      : `You win! ${names[late]} ran out of time.`;
  }

  return outcome === player
    ? "You win! The enemy queen is surrounded."
    : "You lose. Your queen is surrounded.";
}

/** Status text of the player on turn. */
function turnMessage({ position, selection, notice }: PanelInput, canPass: boolean): string {
  if (canPass) return "You have no legal move";

  if (notice) return notice;

  if (selection) return selectionHint(position, selection);

  if (mustPlaceQueen(position)) return "You must place your queen now";

  return position.reserves[position.turn].Q > 0 ? "Pick a tile to place" : "Place or move a tile";
}

/** Tile types in the trays of a game, in order. */
export function trayTypes(expansions: Expansions): TileType[] {
  const unused = EXPANSION_TYPES.filter((type) => !expansions[type]);

  return TILE_TYPES.filter((type) => !unused.some((other) => other === type));
}

/** Panel content of `player`. */
export function panelView(input: PanelInput, player: Player): PanelView {
  const { position, outcome, clock, names, selection } = input;
  const isOnTurn = outcome === null && position.turn === player;
  const canPass = isOnTurn && mustPass(position);
  const queenSides = queenNeighbors(position, player);
  const waiting = `${names[opponent(player)]} is playing`;

  return {
    isActive: isOnTurn || outcome === player,
    message:
      outcome !== null
        ? endMessage(input, player)
        : isOnTurn
          ? turnMessage(input, canPass)
          : waiting,
    queen: queenSides === null ? "" : `Queen ${queenSides}/${SIDES}`,
    time: clock ? formatTimeLeft(timeLeft(clock, player)) : "",
    canPass,
    tray: trayTypes(input.expansions).map((type) => ({
      type,
      count: position.reserves[player][type],
      isPlayable: isOnTurn && placementTargets(position, type).length > 0,
      isSelected: isOnTurn && selection?.kind === "tray" && selection.type === type,
    })),
  };
}

/** True when two panels look the same. */
export function samePanelView(a: PanelView, b: PanelView): boolean {
  return (
    a.isActive === b.isActive &&
    a.message === b.message &&
    a.queen === b.queen &&
    a.time === b.time &&
    a.canPass === b.canPass &&
    a.tray.length === b.tray.length &&
    a.tray.every((item, i) => {
      const other = b.tray[i];

      return (
        item.type === other?.type &&
        item.count === other.count &&
        item.isPlayable === other.isPlayable &&
        item.isSelected === other.isSelected
      );
    })
  );
}
