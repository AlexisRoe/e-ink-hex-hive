import { create } from "zustand";
import { BLACK, NO_EXPANSIONS, WHITE } from "@/engine/hive.constants";
import type { Expansions, Move, Outcome, Player, Position } from "@/engine/hive.types";
import { isLegal, replayMoves } from "@/engine/moves.utils";
import { applyMove, initialPosition, opponent, outcomeOf } from "@/engine/position.utils";
import {
  isMoveList,
  isName,
  isNum,
  isObject,
  isPair,
  isPlayer,
  sanitizeExpansions,
} from "@/storage/guards.utils";
import { readJson, writeJson } from "@/storage/local-storage.utils";
import { GAME_STORAGE_KEY, STORED_TURNS_MAX } from "@/storage/storage.constants";
import {
  type ChessClock,
  chargeClock,
  createClock,
  reviveClock,
  sanitizeClock,
  timedOutPlayer,
} from "./chess-clock.utils";
import { type FinishHow, useHistoryStore } from "./history.store";
import { useSettingsStore } from "./settings.store";

/** A game as it is stored: the position follows from the move list. */
export interface Game {
  /** Start time in ms since the epoch, also the id. */
  id: number;
  /** Player names: White, Black. */
  names: [string, string];
  /** Optional tiles this game is played with; fixed when it starts. */
  expansions: Expansions;
  /** Every turn so far. */
  moves: Move[];
  /** Player who resigned, or null. */
  resigned: Player | null;
  /** The result is in the history. */
  recorded: boolean;
  /** Chess clock; missing in a game without one. */
  clock?: ChessClock;
}

/** The running game and the position its moves lead to. */
export interface GameData {
  /** The running game (persisted). */
  game: Game;
  /** Current position, derived from the moves. */
  position: Position;
}

/** State of the running clock; not persisted, so a closed app uses no time. */
interface ClockState {
  /** `performance.now()` up to which the used time is counted; null while the clock stands still. */
  clockSince: number | null;
}

/** Actions that change the game. */
interface GameActions {
  /** Plays a move of the player on turn; illegal moves are ignored. */
  play: (move: Move) => void;
  /** Takes back a resignation or a loss on time, or else the last turn. */
  undo: () => void;
  /** `player` resigns. */
  resign: (player: Player) => void;
  /** Starts a new game; an unfinished game is recorded as not finished. */
  startNew: () => void;
  /** Goes on with an imported game; an unfinished other game is recorded as not finished. */
  replaceGame: (data: GameData) => void;
  /** Uses new player names in the running game. */
  renamePlayers: (names: [string, string]) => void;
  /** Reloads the game from localStorage (used on start). */
  load: () => void;
  /** Lets the clock of the player on turn run; does nothing when it already runs. */
  resumeClock: () => void;
  /** Counts and saves the used time and stops the clock. */
  pauseClock: () => void;
  /** Counts and saves the used time; ends the game when none is left. */
  tickClock: () => void;
}

/** Game store: state plus actions. */
export type GameState = GameData & ClockState & GameActions;

/** Creates a fresh game with the given player names and expansion tiles. */
export function createGame(
  names: readonly [string, string],
  now = Date.now(),
  expansions: Expansions = NO_EXPANSIONS,
): Game {
  return {
    id: now,
    names: [names[WHITE], names[BLACK]],
    expansions,
    moves: [],
    resigned: null,
    recorded: false,
  };
}

/** Player who lost by resigning or by running out of time, or null. */
function forfeiter(game: Game): Player | null {
  return game.resigned ?? timedOutPlayer(game.clock);
}

/** Result of a game, by resignation, time or surrounded queens; null while it runs. */
export function gameOutcome({ game, position }: GameData): Outcome | null {
  const loser = forfeiter(game);

  return loser === null ? outcomeOf(position) : opponent(loser);
}

/** How a game with a result ended. */
export function finishHow(game: Game): Exclude<FinishHow, "unfinished"> {
  if (game.resigned !== null) return "resigned";

  return timedOutPlayer(game.clock) === null ? "surrounded" : "time";
}

/** A game as saved by any version; those before the expansion tiles have no `expansions`. */
type StoredGame = Omit<Game, "expansions"> & { expansions?: unknown };

/** Type guard for `readJson`: a well-formed stored game (null never passes). */
function isStoredGame(value: unknown): value is StoredGame | null {
  return (
    isObject(value) &&
    isNum(value.id) &&
    isPair(value.names, isName) &&
    isMoveList(value.moves) &&
    (value.resigned === null || isPlayer(value.resigned)) &&
    typeof value.recorded === "boolean"
  );
}

/** Writes the game to the history once. */
function record(data: GameData): Game {
  const { game } = data;

  if (game.recorded) return game;

  const outcome = gameOutcome(data);
  useHistoryStore.getState().add({
    gameId: game.id,
    end: Date.now(),
    names: game.names,
    how: outcome === null ? "unfinished" : finishHow(game),
    outcome,
    turns: game.moves.length,
    moves: game.moves,
    expansions: game.expansions,
  });

  return { ...game, recorded: true };
}

/** Empty game with the names, clock and expansion tiles from the settings. */
function newGameData(): GameData {
  const { names, clockMinutes, expansions } = useSettingsStore.getState();
  const clock = createClock(clockMinutes);

  return {
    game: { ...createGame(names, Date.now(), expansions), ...(clock && { clock }) },
    position: initialPosition(expansions),
  };
}

/**
 * Checks a game from outside the app and plays it through the rules, up to the first illegal
 * move. Copies only known fields; null when it is not a game at all.
 */
export function sanitizeGame(stored: unknown): GameData | null {
  if (!isStoredGame(stored) || stored === null) return null;

  const expansions = sanitizeExpansions(stored.expansions);
  const { position, moves } = replayMoves(stored.moves, expansions);
  const { id, names, resigned } = stored;
  const clock = sanitizeClock(stored.clock);
  const game: Game = {
    id,
    names: [names[WHITE], names[BLACK]],
    expansions,
    moves,
    resigned,
    recorded: false,
    ...(clock && { clock }),
  };

  // A shortened move list is a running game again, so its result can be recorded.
  return {
    game: { ...game, recorded: stored.recorded && gameOutcome({ game, position }) !== null },
    position,
  };
}

/** Loads the saved game, or creates a new one when none is valid. */
function loadGameData(): GameData {
  return sanitizeGame(readJson(GAME_STORAGE_KEY, isStoredGame, null)) ?? newGameData();
}

/** The running game, persisted locally after every change. */
export const useGameStore = create<GameState>()((set, get) => {
  /** Persists and publishes new data, recording the result when the game has ended. */
  const save = (data: GameData) => {
    const game = gameOutcome(data) === null ? data.game : record(data);
    writeJson(GAME_STORAGE_KEY, game);
    set({
      game,
      position: data.position,
      clockSince: get().clockSince === null ? null : performance.now(),
    });
  };

  /**
   * The current data with the time used until now. Saves it only when that ended
   * the game; otherwise the caller saves it together with its own change.
   */
  const settle = (): GameData => {
    const { game, position, clockSince } = get();

    if (
      !game.clock ||
      clockSince === null ||
      game.moves.length === 0 ||
      gameOutcome({ game, position }) !== null
    ) {
      return { game, position };
    }

    const clock = chargeClock(game.clock, position.turn, performance.now() - clockSince);

    if (timedOutPlayer(clock) === null) return { game: { ...game, clock }, position };

    save({ game: { ...game, clock }, position });

    return { game: get().game, position };
  };

  return {
    ...loadGameData(),
    clockSince: null,

    load: () => save(loadGameData()),

    play: (move) => {
      const { game, position } = settle();
      const isOver =
        gameOutcome({ game, position }) !== null || game.moves.length >= STORED_TURNS_MAX;

      if (isOver || !isLegal(position, move)) return;

      save({
        game: { ...game, moves: [...game.moves, move] },
        position: applyMove(position, move),
      });
    },

    undo: () => {
      const wasOver = gameOutcome(get()) !== null;
      const { game, position } = settle();

      // The time ran out before the tap: show that first, a second undo takes it back.
      if (!wasOver && gameOutcome({ game, position }) !== null) return;

      const late = game.resigned === null ? timedOutPlayer(game.clock) : null;

      if (game.resigned === null && late === null && game.moves.length === 0) return;

      if (game.recorded) useHistoryStore.getState().remove(game.id);

      const running = { ...game, resigned: null, recorded: false };

      if (game.resigned !== null) save({ game: running, position });
      else if (game.clock && late !== null) {
        save({ game: { ...running, clock: reviveClock(game.clock, late) }, position });
      } else {
        const replay = replayMoves(game.moves.slice(0, -1), game.expansions);
        save({ game: { ...running, moves: replay.moves }, position: replay.position });
      }
    },

    resign: (player) => {
      const { game, position } = settle();

      if (gameOutcome({ game, position }) === null && game.moves.length > 0) {
        save({ game: { ...game, resigned: player }, position });
      }
    },

    startNew: () => {
      const data = settle();

      if (data.game.moves.length > 0) record(data);

      save(newGameData());
    },

    replaceGame: (next) => {
      const data = settle();

      if (data.game.moves.length > 0 && data.game.id !== next.game.id) record(data);

      save(next);
    },

    renamePlayers: (names) => {
      const { game, position } = settle();
      save({ game: { ...game, names: [names[WHITE], names[BLACK]] }, position });
    },

    resumeClock: () => {
      if (get().clockSince === null) set({ clockSince: performance.now() });
    },

    pauseClock: () => {
      if (get().clockSince === null) return;

      save(settle());
      set({ clockSince: null });
    },

    tickClock: () => save(settle()),
  };
});
