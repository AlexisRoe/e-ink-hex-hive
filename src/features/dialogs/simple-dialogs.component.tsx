import { Button } from "e-ink-ui-lib";
import { BLACK, TURNS_PER_ROUND, WHITE } from "@/engine/hive.constants";
import type { Outcome, Player } from "@/engine/hive.types";
import { finishHow, type Game } from "@/stores/game.store";
import { Modal } from "./modal.component";
import { gameEndText, plural } from "./result-text.utils";

/** Props of {@link MenuDialog}. */
interface MenuDialogProps {
  /** Player names: White, Black. */
  names: readonly [string, string];
  /** A game is running, so players can resign. */
  canResign: boolean;
  /** Starts a new game. */
  onNew: () => void;
  /** Opens the history. */
  onHistory: () => void;
  /** Opens the settings. */
  onSettings: () => void;
  /** Opens the guide. */
  onGuide: () => void;
  /** Opens export and import. */
  onTransfer: () => void;
  /** The given player resigns. */
  onResign: (player: Player) => void;
  /** Closes the menu. */
  onClose: () => void;
}

/** Main menu; resign buttons only while a game is running. */
export function MenuDialog({
  names,
  canResign,
  onNew,
  onHistory,
  onSettings,
  onGuide,
  onTransfer,
  onResign,
  onClose,
}: MenuDialogProps) {
  return (
    <Modal title="Menu" onClose={onClose}>
      <div className="row">
        <Button.Outlined onClick={onNew}>New game</Button.Outlined>
        <Button.Outlined onClick={onHistory}>History</Button.Outlined>
      </div>
      <div className="row">
        <Button.Outlined onClick={onSettings}>Settings</Button.Outlined>
        <Button.Outlined onClick={onGuide}>How to play</Button.Outlined>
        <Button.Outlined onClick={onTransfer}>Export / import</Button.Outlined>
      </div>
      {canResign && (
        <div className="row">
          {[WHITE, BLACK].map((player) => (
            <Button.Outlined key={player} onClick={() => onResign(player)}>
              {names[player]} resigns
            </Button.Outlined>
          ))}
        </div>
      )}
      <div className="row">
        <Button onClick={onClose}>Back to game</Button>
      </div>
    </Modal>
  );
}

/** Confirmation before abandoning an unfinished game. */
export function ConfirmNewDialog({ onNew, onClose }: { onNew: () => void; onClose: () => void }) {
  return (
    <Modal title="Start a new game?" onClose={onClose}>
      <p>The current game is not finished. It will be kept in the history as unfinished.</p>
      <div className="row">
        <Button onClick={onNew}>Start new game</Button>
        <Button.Outlined onClick={onClose}>Keep playing</Button.Outlined>
      </div>
    </Modal>
  );
}

/** Props of {@link GameOverDialog}. */
interface GameOverDialogProps {
  /** The finished game. */
  game: Game;
  /** Its result. */
  outcome: Outcome;
  /** Starts a new game. */
  onNew: () => void;
  /** Opens the history. */
  onHistory: () => void;
  /** Replays the game. */
  onReplay: () => void;
  /** Closes the dialog to look at the board. */
  onClose: () => void;
}

/** Result of a finished game. */
export function GameOverDialog({
  game,
  outcome,
  onNew,
  onHistory,
  onReplay,
  onClose,
}: GameOverDialogProps) {
  const { title, reason } = gameEndText(outcome, finishHow(game), game.names);
  const rounds = Math.ceil(game.moves.length / TURNS_PER_ROUND);

  return (
    <Modal title={title} onClose={onClose}>
      <p>{reason}</p>
      <p>
        Finished in <b>{plural(rounds, "round")}</b> ({plural(game.moves.length, "turn")}).
      </p>
      <div className="row">
        <Button onClick={onNew}>New game</Button>
        <Button.Outlined onClick={onHistory}>History</Button.Outlined>
        <Button.Outlined onClick={onReplay}>Replay</Button.Outlined>
        <Button.Outlined onClick={onClose}>Look at board</Button.Outlined>
      </div>
    </Modal>
  );
}

/** Confirmation before clearing the history. */
export function ConfirmClearDialog({
  onClear,
  onCancel,
}: {
  onClear: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal title="Clear all history?" onClose={onCancel}>
      <p>This removes every recorded game and the win counts.</p>
      <div className="row">
        <Button onClick={onClear}>Clear</Button>
        <Button.Outlined onClick={onCancel}>Cancel</Button.Outlined>
      </div>
    </Modal>
  );
}
