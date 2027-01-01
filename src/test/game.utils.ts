import type { Move } from "@/engine/hive.types";
import { GAME_STORAGE_KEY } from "@/storage/storage.constants";
import { createGame, type Game, useGameStore } from "@/stores/game.store";
import games from "./sample-games.json";

/** Recorded games: a win, a draw, a forced pass, a beetle on a stack and a free ant. */
export const SAMPLE_GAMES = games as unknown as Readonly<Record<keyof typeof games, Move[]>>;

/** White: beetle and queen; Black: queen and grasshopper; all in one line. White to move. */
export const OPENING: readonly Move[] = [
  ["p", "B", "0,0"],
  ["p", "Q", "1,0"],
  ["p", "Q", "-1,0"],
  ["p", "G", "2,0"],
];

/** Stores a game as if it had been saved earlier and loads it. */
export function loadGame(moves: readonly Move[], patch: Partial<Game> = {}): void {
  const game = { ...createGame(["White", "Black"], 1000), moves, ...patch };
  localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(game));
  useGameStore.getState().load();
}

/** Current game data. */
export const gameState = () => useGameStore.getState();
