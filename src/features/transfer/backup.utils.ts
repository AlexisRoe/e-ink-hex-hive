import { replayMoves } from "@/engine/moves.utils";
import { isInt, isObject } from "@/storage/guards.utils";
import { type Game, type GameData, gameOutcome, sanitizeGame } from "@/stores/game.store";
import {
  type HistoryEntry,
  limitReplays,
  missingGames,
  sanitizeHistory,
  withoutMoves,
} from "@/stores/history.store";
import { type SettingsData, sanitizeSettings } from "@/stores/settings.store";

/** Marks a file as an export of this app. */
export const BACKUP_FORMAT = "hive-export";

/** Version of the file format; goes up when older apps can no longer read a file. */
export const BACKUP_VERSION = 1;

/** Digits of a day or month in a file name. */
const DATE_DIGITS = 2;

/** Checked content of an export. */
export interface Backup {
  /** The running game, or null when none was running. */
  game: GameData | null;
  /** Recorded games, each once. */
  history: HistoryEntry[];
  /** Settings, or null when the file has none. */
  settings: SettingsData | null;
}

/** Result of reading a file: its content, or the reason why it cannot be used. */
export type ParsedBackup = { backup: Backup } | { error: string };

/** True for a game with a move and without a result. */
export function isRunning({ game, position }: GameData): boolean {
  return game.moves.length > 0 && gameOutcome({ game, position }) === null;
}

/** Content of an export file. A game that is over is already in the history. */
export function createBackup(
  current: GameData,
  history: readonly HistoryEntry[],
  settings: SettingsData,
): string {
  const game: Game | null = isRunning(current) ? current.game : null;

  return JSON.stringify({
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    game,
    history,
    settings: sanitizeSettings(settings),
  });
}

/** Name of an export without its extension, e.g. "hive-2027-01-01", in local time. */
export function backupName(date: Date): string {
  const pad = (value: number) => String(value).padStart(DATE_DIGITS, "0");

  return `hive-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The entry, without its moves unless the rules allow all of them. */
function checkReplay(entry: HistoryEntry): HistoryEntry {
  if (!entry.moves) return entry;

  const { moves } = replayMoves(entry.moves, entry.expansions);

  return moves.length === entry.moves.length ? entry : withoutMoves(entry);
}

/** Parses JSON; undefined when it is none. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * Reads an export. The text is untrusted: everything passes the checks for stored data,
 * moves are played through the rules, and unknown fields are dropped.
 */
export function parseBackup(text: string): ParsedBackup {
  const file = parseJson(text);

  if (
    !isObject(file) ||
    file.format !== BACKUP_FORMAT ||
    !isInt(file.version, 1, Number.MAX_SAFE_INTEGER)
  ) {
    return { error: "This is not an export of Hive." };
  }

  if (file.version > BACKUP_VERSION) {
    return { error: "This file is from a newer version of Hive. Update the app first." };
  }

  const game = sanitizeGame(file.game);
  const backup: Backup = {
    game: game && isRunning(game) ? game : null,
    history: limitReplays(missingGames([], sanitizeHistory(file.history))).map(checkReplay),
    settings: isObject(file.settings) ? sanitizeSettings(file.settings) : null,
  };

  return backup.game || backup.history.length || backup.settings
    ? { backup }
    : { error: "This file contains nothing that can be imported." };
}
