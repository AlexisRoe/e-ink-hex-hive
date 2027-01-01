import { type ChangeEvent, useRef } from "react";
import { BLACK, WHITE } from "@/engine/hive.constants";
import { Modal } from "@/features/dialogs/modal.component";
import { plural } from "@/features/dialogs/result-text.utils";
import type { ImportChoice } from "./apply-backup.utils";
import type { Backup } from "./backup.utils";
import { type PendingImport, useTransfer } from "./transfer.hook";

/** Files offered by the file picker; shared exports are text files. */
const ACCEPTED_FILES = ".json,.txt,application/json,text/plain";

/** Props of {@link ImportSummary}. */
interface ImportSummaryProps {
  /** The checked file. */
  pending: PendingImport;
  /** Chooses or drops a part. */
  onChoose: (patch: Partial<ImportChoice>) => void;
  /** Imports the chosen parts. */
  onConfirm: () => void;
  /** Goes back without importing. */
  onCancel: () => void;
}

/** Content of a file, with a choice for every part. */
function ImportSummary({ pending, onChoose, onConfirm, onCancel }: ImportSummaryProps) {
  const { fileName, backup, newGames, gameEffect, choice } = pending;
  const { game, history, settings } = backup;

  /** Checkbox of one part with a line that says what happens. */
  const part = (key: keyof ImportChoice, title: string, effect: string, isUseful = true) => (
    <label className="check">
      <input
        type="checkbox"
        checked={choice[key]}
        disabled={!isUseful}
        onChange={(event) => onChoose({ [key]: event.target.checked })}
      />
      <span>
        <b>{title}</b>
        {effect && <br />}
        {effect}
      </span>
    </label>
  );

  return (
    <>
      <p className="file-name">{fileName} contains:</p>
      {history.length > 0 &&
        part(
          "history",
          `${plural(history.length, "game")} in the history`,
          newGames > 0 ? `Adds ${plural(newGames, "new game")}.` : "All of them are already here.",
          newGames > 0,
        )}
      {game &&
        part(
          "game",
          `Running game of ${game.game.names[WHITE]} and ${game.game.names[BLACK]}, ${plural(game.game.moves.length, "turn")}`,
          gameEffect,
        )}
      {settings && part("settings", "Settings", "Replaces the settings on this device.")}
      <div className="row">
        <button
          type="button"
          className="pri"
          disabled={!choice.history && !choice.game && !choice.settings}
          onClick={onConfirm}
        >
          Import
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </>
  );
}

/** Props of {@link TransferDialog}. */
interface TransferDialogProps {
  /** Takes over parts of an export; false when there is no room for them. */
  onImport: (backup: Backup, choice: ImportChoice) => boolean;
  /** Closes the dialog. */
  onClose: () => void;
}

/** Saves everything in one file and reads such a file again, after a confirmation. */
export function TransferDialog({ onImport, onClose }: TransferDialogProps) {
  const transfer = useTransfer(onImport);
  const { message, pending } = transfer;
  const inputRef = useRef<HTMLInputElement>(null);

  /** Reads the picked file; clearing the input allows the same file again. */
  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (file) void transfer.read(file);

    event.target.value = "";
  };

  // The key makes a new dialog of each step, so that the focus moves along.
  if (pending) {
    return (
      <Modal key="confirm" title="Import this file?" onClose={onClose}>
        <ImportSummary
          pending={pending}
          onChoose={transfer.choose}
          onConfirm={transfer.confirm}
          onCancel={transfer.cancel}
        />
      </Modal>
    );
  }

  return (
    <Modal key="start" title="Export and import" onClose={onClose}>
      <p>
        An export is one file with the running game, the history and the settings. Keep it as a
        backup or import it on another device.
      </p>
      {message && <p role={message.isError ? "alert" : "status"}>{message.text}</p>}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_FILES}
        aria-label="File to import"
        hidden
        onChange={onFile}
      />
      <div className="row">
        <button type="button" onClick={transfer.download}>
          Export
        </button>
        {transfer.canShare && (
          <button type="button" onClick={transfer.share}>
            Share export
          </button>
        )}
        <button type="button" onClick={() => inputRef.current?.click()}>
          Import
        </button>
      </div>
      <div className="row">
        <button type="button" className="pri" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
