import { create } from "zustand";
import { HISTORY_REPLAYS_MAX, REPLAY_TURNS_MAX } from "@/config/app.config";
import { BLACK, WHITE } from "@/engine/hive.constants";
import type { Expansions, Move, Outcome } from "@/engine/hive.types";
import {
  isExpansions,
  isInt,
  isMoveList,
  isName,
  isNum,
  isObject,
  isOutcome,
  isPair,
  isPlayer,
  isTurnCount,
  sanitizeExpansions,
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
  /** Every turn, for a replay; missing in old, very long and damaged entries. */
  moves?: readonly Move[];
  /** Optional tiles the moves were played with; always present together with `moves`. */
  expansions?: Expansions;
}

/** The fields every entry has; the moves for a replay are checked on their own. */
type HistoryResult = Omit<HistoryEntry, "moves" | "expansions">;

/** True for an entry with a structurally valid result. */
export function isHistoryEntry(value: unknown): value is HistoryResult & Record<string, unknown> {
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

/** The entry without the moves for a replay. */
export function withoutMoves({ moves, expansions, ...result }: HistoryEntry): HistoryEntry {
  return result;
}

/** Copies the known fields of a valid entry; damaged moves cost only the replay. */
function cleanEntry(entry: HistoryResult & Record<string, unknown>): HistoryEntry {
  const { n, gameId, end, names, how, outcome, turns, moves, expansions } = entry;
  const result: HistoryResult = {
    n,
    gameId,
    end,
    names: [names[WHITE], names[BLACK]],
    how,
    outcome,
    turns,
  };
  const isReplayable =
    turns > 0 && isMoveList(moves) && moves.length === turns && isExpansions(expansions);

  return isReplayable ? { ...result, moves, expansions: sanitizeExpansions(expansions) } : result;
}

/** Keeps the valid entries of stored history data. */
export function sanitizeHistory(value: unknown): HistoryEntry[] {
  return Array.isArray(value) ? value.filter(isHistoryEntry).map(cleanEntry) : [];
}

/** Keeps the moves of the newest games only, so the history cannot outgrow the storage. */
export function limitReplays(entries: readonly HistoryEntry[]): HistoryEntry[] {
  let replays = 0;

  return [...entries]
    .reverse()
    .map((entry) => {
      if (!entry.moves) return entry;

      if (entry.moves.length > REPLAY_TURNS_MAX || replays >= HISTORY_REPLAYS_MAX) {
        return withoutMoves(entry);
      }

      replays++;

      return entry;
    })
    .reverse();
}

/** The games of `imported` that are not in `entries` yet, each once. */
export function missingGames(
  entries: readonly HistoryEntry[],
  imported: readonly HistoryEntry[],
): HistoryEntry[] {
  const known = new Set(entries.map((entry) => entry.gameId));

  return imported.filter(({ gameId }) => {
    const isNew = !known.has(gameId);
    known.add(gameId);

    return isNew;
  });
}

/** Accepts any stored value; `sanitizeHistory` filters it afterwards. */
const isAnything = (_value: unknown): _value is unknown => true;

/** Data of a new entry; the running number is assigned by the store. */
export type NewHistoryEntry = Omit<HistoryEntry, "n">;

/** History plus its actions. */
export interface HistoryState {
  /** Recorded games, oldest first. */
  entries: HistoryEntry[];
  /**
   * Appends an entry with the next running number. It replaces an earlier entry of the same
   * game, except that an unfinished game never replaces a result.
   */
  add: (entry: NewHistoryEntry) => void;
  /** Removes the entry of a game whose end was undone. */
  remove: (gameId: number) => void;
  /** Removes every entry. */
  clear: () => void;
  /**
   * Adds the games that are not in the history yet, in order of their end, and numbers all
   * entries again. Returns false, with nothing changed, when the storage has no room.
   */
  merge: (imported: readonly HistoryEntry[]) => boolean;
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
  /**
   * Persists and publishes new entries. When the storage is full the moves go, so that every
   * result is kept. Returns false when nothing could be saved.
   */
  const save = (next: readonly HistoryEntry[], isOptional = false): boolean => {
    const entries = limitReplays(next);

    if (writeJson(HISTORY_STORAGE_KEY, entries)) {
      set({ entries });

      return true;
    }

    const results = entries.map(withoutMoves);
    const isSaved = writeJson(HISTORY_STORAGE_KEY, results);

    if (isSaved || !isOptional) set({ entries: isSaved ? results : entries });

    return isSaved;
  };

  return {
    entries: sanitizeHistory(readJson(HISTORY_STORAGE_KEY, isAnything, [])),
    add: (entry) => {
      const isSame = (other: HistoryEntry) => other.gameId === entry.gameId;
      const known = get().entries.find(isSame);

      if (known && known.how !== "unfinished" && entry.how === "unfinished") return;

      const previous = get().entries.filter((other) => !isSame(other));
      save([...previous, { n: (previous.at(-1)?.n ?? 0) + 1, ...entry }]);
    },
    remove: (gameId) => {
      save(get().entries.filter((entry) => entry.gameId !== gameId));
    },
    clear: () => {
      save([]);
    },
    merge: (imported) => {
      const { entries } = get();
      const added = missingGames(entries, imported);

      if (added.length === 0) return true;

      const merged = [...entries, ...added].sort((a, b) => a.end - b.end);

      return save(
        merged.map((entry, index) => ({ ...entry, n: index + 1 })),
        true,
      );
    },
  };
});
