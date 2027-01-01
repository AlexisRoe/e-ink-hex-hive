import { useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { WHITE } from "@/engine/hive.constants";
import type { Move, Outcome, Player, Position, Space, TileType } from "@/engine/hive.types";
import { heightAt, opponent } from "@/engine/position.utils";
import {
  decideTap,
  type Selection,
  selectionTakeable,
  selectionTargets,
} from "@/features/board/board-tap.utils";
import type { DialogKind } from "@/features/dialogs/dialog.types";
import { applyBackup, type ImportChoice } from "@/features/transfer/apply-backup.utils";
import type { Backup } from "@/features/transfer/backup.utils";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { type Game, gameOutcome, useGameStore } from "@/stores/game.store";
import { useHistoryStore } from "@/stores/history.store";
import { type SettingsData, useSettingsStore } from "@/stores/settings.store";
import { useChessClock } from "./chess-clock.hook";

/** What the player on turn is doing; gone after every turn and not persisted. */
interface Interaction {
  /** Tile picked up, or null. */
  selection: Selection | null;
  /** Hint after a tap that did nothing, or null. */
  notice: string | null;
  /** Stack whose contents are shown, or null. */
  peek: Space | null;
}

/** Nothing selected, nothing shown. */
const IDLE: Interaction = { selection: null, notice: null, peek: null };

/** Everything the game screen shows and every handler it wires to its parts. */
export interface GameController extends Interaction {
  /** The running game. */
  game: Game;
  /** Current position. */
  position: Position;
  /** Result, or null while the game runs. */
  outcome: Outcome | null;
  /** Spaces the selected tile can go to. */
  targets: readonly Space[];
  /** Tiles the selected pillbug can take. */
  takeable: readonly Space[];
  /** There is something to take back. */
  canUndo: boolean;
  /** Open dialog, or null. */
  dialog: DialogKind | null;
  /** Player the open dialog faces. */
  dialogPlayer: Player;
  /** Opens a dialog. */
  openDialog: (kind: DialogKind) => void;
  /** Opens the menu for `player`, who tapped its button. */
  openMenu: (player: Player) => void;
  /** Turns the open dialog, and the dialogs opened from it, to the other player. */
  turnDialog: () => void;
  /** Closes the open dialog. */
  closeDialog: () => void;
  /** Picks a tile from the tray, or puts it back (stable identity). */
  onPick: (type: TileType) => void;
  /** Passes the turn (stable identity). */
  onPass: () => void;
  /** Handles a tap on the board. */
  onTap: (space: Space) => void;
  /** Shows the contents of a held stack. */
  onHold: (space: Space) => void;
  /** Hides the contents of a stack. */
  closePeek: () => void;
  /** Takes back the last turn. */
  undo: () => void;
  /** Starts a new game at once and closes the dialog. */
  startNew: () => void;
  /** Starts a new game, asking first while a game is running. */
  askNew: () => void;
  /** `player` resigns. */
  resign: (player: Player) => void;
  /** Saves the settings; the running game takes over the names, an empty one everything. */
  saveSettings: (data: SettingsData) => void;
  /** Clears the game history. */
  clearHistory: () => void;
  /** Takes over the chosen parts of an export; false, with nothing changed, without room. */
  importBackup: (backup: Backup, choice: ImportChoice) => boolean;
}

/** Game screen logic: reads the game store, tracks the selection and the open dialog. */
export function useGameController(): GameController {
  const { game, position } = useGameStore(
    useShallow((state) => ({ game: state.game, position: state.position })),
  );
  const actions = useGameStore.getState();
  const [interaction, setInteraction] = useState<Interaction>(IDLE);
  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const [dialogPlayer, setDialogPlayer] = useState<Player>(WHITE);
  const outcome = gameOutcome({ game, position });
  const { selection } = interaction;
  const targets = useMemo(() => selectionTargets(position, selection), [position, selection]);
  const takeable = useMemo(() => selectionTakeable(position, selection), [position, selection]);

  useChessClock(dialog !== null);

  // Show the result whenever a game ends (and on start when the last game is over).
  // A tile may still be selected when the time runs out.
  useEffect(() => {
    if (outcome === null) return;

    setInteraction(IDLE);

    if (outcome !== "draw") setDialogPlayer(outcome);

    setDialog("over");
  }, [outcome]);

  /** Plays a move and drops the selection. */
  const play = (move: Move) => {
    setInteraction(IDLE);
    actions.play(move);
  };

  const startNew = () => {
    setInteraction(IDLE);
    setDialog(null);
    actions.startNew();
  };

  const onPick = useStableCallback((type: TileType) => {
    const isPicked = selection?.kind === "tray" && selection.type === type;
    setInteraction({ ...IDLE, selection: isPicked ? null : { kind: "tray", type } });
  });

  const onPass = useStableCallback(() => play(["x"]));

  /** Shows the contents of a stack; does nothing on a single tile. */
  const onHold = (space: Space) => {
    if (heightAt(position.board, space) > 1) setInteraction({ ...interaction, peek: space });
  };

  const onTap = (space: Space) => {
    if (outcome !== null) {
      setInteraction({ ...IDLE, peek: heightAt(position.board, space) > 1 ? space : null });

      return;
    }

    const { move, ...next } = decideTap(position, selection, space);

    if (move) play(move);
    else setInteraction(next);
  };

  return {
    game,
    position,
    outcome,
    ...interaction,
    targets,
    takeable,
    canUndo: game.moves.length > 0,
    dialog,
    dialogPlayer,
    openDialog: setDialog,
    openMenu: (player) => {
      setDialogPlayer(player);
      setDialog("menu");
    },
    turnDialog: () => setDialogPlayer(opponent),
    closeDialog: () => setDialog(null),
    onPick,
    onPass,
    onTap,
    onHold,
    closePeek: () => setInteraction({ ...interaction, peek: null }),
    undo: () => {
      setInteraction(IDLE);
      actions.undo();
    },
    startNew,
    askNew: () => {
      if (outcome !== null || game.moves.length === 0) startNew();
      else setDialog("askNew");
    },
    resign: (player) => {
      setInteraction(IDLE);
      setDialog(null);
      actions.resign(player);
    },
    saveSettings: (data) => {
      useSettingsStore.getState().save(data);

      // Clock and expansion tiles of a game are fixed, but an empty one can simply start again.
      if (game.moves.length === 0) actions.startNew();
      else actions.renamePlayers(data.names);

      setDialog(null);
    },
    clearHistory: () => {
      useHistoryStore.getState().clear();
      setDialog(null);
    },
    importBackup: (backup, choice) => {
      setInteraction(IDLE);

      return applyBackup(backup, choice);
    },
  };
}
