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
import { useHistoryStore } from "./history.store";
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
}

/** The running game and the position its moves lead to. */
export interface GameData {
  /** The running game (persisted). */
  game: Game;
  /** Current position, derived from the moves. */
  position: Position;
}

/** Actions that change the game. */
interface GameActions {
  /** Plays a move of the player on turn; illegal moves are ignored. */
  play: (move: Move) => void;
  /** Takes back a resignation or else the last turn. */
  undo: () => void;
  /** `player` resigns. */
  resign: (player: Player) => void;
  /** Starts a new game; an unfinished game is recorded as not finished. */
  startNew: () => void;
  /** Uses new player names in the running game. */
  renamePlayers: (names: [string, string]) => void;
  /** Reloads the game from localStorage (used on start). */
  load: () => void;
}

/** Game store: state plus actions. */
export type GameState = GameData & GameActions;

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

/** Result of a game, by resignation or by surrounded queens; null while it runs. */
export function gameOutcome({ game, position }: GameData): Outcome | null {
  return game.resigned === null ? outcomeOf(position) : opponent(game.resigned);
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
  const how = game.resigned === null ? "surrounded" : "resigned";
  useHistoryStore.getState().add({
    gameId: game.id,
    end: Date.now(),
    names: game.names,
    how: outcome === null ? "unfinished" : how,
    outcome,
    turns: game.moves.length,
  });

  return { ...game, recorded: true };
}

/** Empty game with the names and expansion tiles from the settings. */
function newGameData(): GameData {
  const { names, expansions } = useSettingsStore.getState();

  return {
    game: createGame(names, Date.now(), expansions),
    position: initialPosition(expansions),
  };
}

/** Loads the saved game, or creates a new one when none is valid. */
function loadGameData(): GameData {
  const stored = readJson<StoredGame | null>(GAME_STORAGE_KEY, isStoredGame, null);

  if (!stored) return newGameData();

  const expansions = sanitizeExpansions(stored.expansions);
  const { position, moves } = replayMoves(stored.moves, expansions);
  const game = { ...stored, expansions, moves };

  // A shortened move list is a running game again, so its result can be recorded.
  return {
    game: { ...game, recorded: stored.recorded && gameOutcome({ game, position }) !== null },
    position,
  };
}

/** The running game, persisted locally after every change. */
export const useGameStore = create<GameState>()((set, get) => {
  /** Persists and publishes new data, recording the result when the game has ended. */
  const save = (data: GameData) => {
    const game = gameOutcome(data) === null ? data.game : record(data);
    writeJson(GAME_STORAGE_KEY, game);
    set({ game, position: data.position });
  };

  return {
    ...loadGameData(),

    load: () => save(loadGameData()),

    play: (move) => {
      const { game, position } = get();
      const isOver = gameOutcome(get()) !== null || game.moves.length >= STORED_TURNS_MAX;

      if (isOver || !isLegal(position, move)) return;

      save({
        game: { ...game, moves: [...game.moves, move] },
        position: applyMove(position, move),
      });
    },

    undo: () => {
      const { game, position } = get();

      if (game.resigned === null && game.moves.length === 0) return;

      if (game.recorded) useHistoryStore.getState().remove(game.id);

      const running = { ...game, resigned: null, recorded: false };

      if (game.resigned !== null) save({ game: running, position });
      else {
        const replay = replayMoves(game.moves.slice(0, -1), game.expansions);
        save({ game: { ...running, moves: replay.moves }, position: replay.position });
      }
    },

    resign: (player) => {
      const { game, position } = get();

      if (gameOutcome(get()) === null && game.moves.length > 0) {
        save({ game: { ...game, resigned: player }, position });
      }
    },

    startNew: () => {
      if (get().game.moves.length > 0) record(get());

      save(newGameData());
    },

    renamePlayers: (names) => {
      const { game, position } = get();
      save({ game: { ...game, names: [names[WHITE], names[BLACK]] }, position });
    },
  };
});
