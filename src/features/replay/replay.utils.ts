import type { Expansions, Move, Outcome, Player, Position, Space } from "@/engine/hive.types";
import { replayMoves } from "@/engine/moves.utils";
import { applyMove, initialPosition } from "@/engine/position.utils";
import { historyResultText } from "@/features/dialogs/result-text.utils";
import { type TrayItem, trayTypes } from "@/features/panel/panel-view.utils";
import { finishHow, type Game } from "@/stores/game.store";
import type { HistoryEntry } from "@/stores/history.store";

/** A recorded game as the replay needs it. */
export interface ReplayGame {
  /** Id of the game. */
  id: number;
  /** Player names: White, Black. */
  names: readonly [string, string];
  /** Optional tiles of the game. */
  expansions: Expansions;
  /** Every turn. */
  moves: readonly Move[];
  /** How it ended, shown after the last turn. */
  result: string;
}

/** The replay of a history entry, or null when its moves are not known. */
export function replayOfEntry(entry: HistoryEntry): ReplayGame | null {
  const { gameId, names, moves, expansions } = entry;

  if (!moves || !expansions) return null;

  return { id: gameId, names, expansions, moves, result: historyResultText(entry) };
}

/** The replay of the game that has just ended. */
export function replayOfGame(game: Game, outcome: Outcome): ReplayGame {
  const { id, names, expansions, moves } = game;
  const result = historyResultText({ outcome, how: finishHow(game), names });

  return { id, names, expansions, moves, result };
}

/** The start position and the one after every turn, up to the first illegal move. */
export function replayPositions({ moves, expansions }: ReplayGame): Position[] {
  let position = initialPosition(expansions);
  const positions = [position];

  for (const move of replayMoves(moves, expansions).moves) {
    position = applyMove(position, move);
    positions.push(position);
  }

  return positions;
}

/** Every space that is filled at some point. */
export function usedSpaces(positions: readonly Position[]): Space[] {
  return [...new Set(positions.flatMap(({ board }) => Object.keys(board)))];
}

/** Tray of `player` at one point of the game; nothing in it can be picked. */
export function replayTray(position: Position, expansions: Expansions, player: Player): TrayItem[] {
  return trayTypes(expansions).map((type) => ({
    type,
    count: position.reserves[player][type],
    isPlayable: false,
    isSelected: false,
  }));
}

/** Status text: always says that this is a replay, at the end also the result. */
export function replayMessage(game: ReplayGame, turn: number, lastTurn: number): string {
  if (turn < lastTurn) return "Replay";

  return lastTurn < game.moves.length
    ? "Replay. The rest cannot be read."
    : `Replay. ${game.result}`;
}
