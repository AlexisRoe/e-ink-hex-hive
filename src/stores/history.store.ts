import { create } from "zustand";
import type { Outcome } from "@/engine/hive.types";
import {
  isInt,
  isName,
  isNum,
  isObject,
  isOutcome,
  isPair,
  isPlayer,
  isTurnCount,
} from "@/storage/guards.utils";
import { readJson, writeJson } from "@/storage/local-storage.utils";
import { HISTORY_STORAGE_KEY } from "@/storage/storage.constants";

/** How a game ended. */
export type FinishHow = "surrounded" | "resigned" | "time" | "unfinished";

/** One finished or abandoned game in the history. */
export interface HistoryEntry {
  /** Running number, starting at 1. */
  n: number;
  /** Id of the recorded game. */
  gameId: number;
  /** End time in ms since the epoch. */
  end: number;
  /** Player names, White first. */
  names: [string, string];
  /** How the game ended. */
  how: FinishHow;
  /** Winner or draw; null for an abandoned game. */
  outcome: Outcome | null;
  /** Turns played by both players. */
  turns: number;
}

/** True for a structurally valid history entry. */
export function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (!isObject(value)) return false;

  const isResultValid =
    value.how === "unfinished"
      ? value.outcome === null
      : value.how === "time"
        ? isPlayer(value.outcome)
        : (value.how === "surrounded" || value.how === "resigned") && isOutcome(value.outcome);

  return (
    isResultValid &&
    isInt(value.n, 1, Number.MAX_SAFE_INTEGER) &&
    isNum(value.gameId) &&
    isNum(value.end) &&
    isPair(value.names, isName) &&
    isTurnCount(value.turns)
  );
}

/** Keeps the valid entries of stored history data. */
export function sanitizeHistory(value: unknown): HistoryEntry[] {
  return Array.isArray(value) ? value.filter(isHistoryEntry) : [];
}

/** Accepts any stored value; `sanitizeHistory` filters it afterwards. */
const isAnything = (_value: unknown): _value is unknown => true;

/** Data of a new entry; the running number is assigned by the store. */
export type NewHistoryEntry = Omit<HistoryEntry, "n">;

/** History plus its actions. */
export interface HistoryState {
  /** Recorded games, oldest first. */
  entries: HistoryEntry[];
  /** Appends an entry with the next running number. */
  add: (entry: NewHistoryEntry) => void;
  /** Removes the entry of a game whose end was undone. */
  remove: (gameId: number) => void;
  /** Removes every entry. */
  clear: () => void;
}

/** The games to show: every entry, or only fully played games (not resigned, lost on time or abandoned). */
export function visibleHistory(
  entries: readonly HistoryEntry[],
  showAll: boolean,
): readonly HistoryEntry[] {
  return showAll ? entries : entries.filter((entry) => entry.how === "surrounded");
}

/** Wins per colour and draws. */
export interface WinStats {
  /** Wins of White and Black. */
  wins: [number, number];
  /** Drawn games. */
  draws: number;
}

/** Counts wins by colour and draws; abandoned games are ignored. */
export function winStats(entries: readonly HistoryEntry[]): WinStats {
  const stats: WinStats = { wins: [0, 0], draws: 0 };

  for (const { outcome } of entries) {
    if (outcome === "draw") stats.draws++;
    else if (outcome !== null) stats.wins[outcome]++;
  }

  return stats;
}

/** Game history, persisted locally. */
export const useHistoryStore = create<HistoryState>()((set, get) => {
  /** Persists and publishes new entries. */
  const save = (entries: HistoryEntry[]) => {
    writeJson(HISTORY_STORAGE_KEY, entries);
    set({ entries });
  };

  return {
    entries: sanitizeHistory(readJson(HISTORY_STORAGE_KEY, isAnything, [])),
    add: (entry) => {
      const previous = get().entries;
      save([...previous, { n: (previous.at(-1)?.n ?? 0) + 1, ...entry }]);
    },
    remove: (gameId) => save(get().entries.filter((entry) => entry.gameId !== gameId)),
    clear: () => save([]),
  };
});
