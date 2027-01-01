import { useGameStore } from "@/stores/game.store";
import { useHistoryStore } from "@/stores/history.store";
import { useSettingsStore } from "@/stores/settings.store";
import type { Backup } from "./backup.utils";

/** Which parts of an export to take over. */
export interface ImportChoice {
  /** Add the recorded games that are missing here. */
  history: boolean;
  /** Replace the running game. */
  game: boolean;
  /** Replace the settings. */
  settings: boolean;
}

/**
 * Takes over the chosen parts through the stores, so a running game or clock cannot
 * overwrite them. The history goes first, because only it can be too large: then the
 * result is false and nothing has changed.
 */
export function applyBackup(backup: Backup, choice: ImportChoice): boolean {
  if (choice.history && !useHistoryStore.getState().merge(backup.history)) return false;

  const { game, replaceGame, startNew } = useGameStore.getState();
  const settings = choice.settings ? backup.settings : null;

  if (settings) useSettingsStore.getState().save(settings);

  if (choice.game && backup.game) replaceGame(backup.game);
  else if (settings && game.moves.length === 0) startNew();

  return true;
}
