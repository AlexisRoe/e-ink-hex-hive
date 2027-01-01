import { useState } from "react";
import { DOWNLOAD_URL_MS, IMPORT_MAX_BYTES } from "@/config/app.config";
import { useGameStore } from "@/stores/game.store";
import { missingGames, useHistoryStore } from "@/stores/history.store";
import { DEFAULT_SETTINGS, sanitizeSettings, useSettingsStore } from "@/stores/settings.store";
import type { ImportChoice } from "./apply-backup.utils";
import { type Backup, backupName, createBackup, isRunning, parseBackup } from "./backup.utils";

/** Result of the last action, shown in the dialog. */
export interface TransferMessage {
  /** What happened. */
  text: string;
  /** Something went wrong. */
  isError: boolean;
}

/** A checked file that waits for the confirmation. */
export interface PendingImport {
  /** Name of the file. */
  fileName: string;
  /** Its content. */
  backup: Backup;
  /** Recorded games that are missing here. */
  newGames: number;
  /** What the running game does to the one on the board, or "" when none has begun. */
  gameEffect: string;
  /** Parts to take over. */
  choice: ImportChoice;
}

/** State and actions of the export and import dialog. */
export interface Transfer {
  /** Result of the last action, or null. */
  message: TransferMessage | null;
  /** File to confirm, or null. */
  pending: PendingImport | null;
  /** The device can share files. */
  canShare: boolean;
  /** Saves the export as a download. */
  download: () => void;
  /** Opens the share sheet with the export. */
  share: () => Promise<void>;
  /** Reads and checks a file; nothing is imported yet. */
  read: (file: File) => Promise<void>;
  /** Chooses or drops a part of the file. */
  choose: (patch: Partial<ImportChoice>) => void;
  /** Takes over the chosen parts. */
  confirm: () => void;
  /** Goes back without importing. */
  cancel: () => void;
}

/** Everything worth keeping, as the text of an export. */
function currentBackup(): string {
  return createBackup(
    useGameStore.getState(),
    useHistoryStore.getState().entries,
    useSettingsStore.getState(),
  );
}

/** The export as a text file: browsers refuse to share files with the type JSON. */
function shareableFile(content: string): File {
  return new File([content], `${backupName(new Date())}.txt`, { type: "text/plain" });
}

/** True when the browser can share files such as the export. */
function canShareFiles(): boolean {
  return navigator.canShare?.({ files: [shareableFile("{}")] }) ?? false;
}

/** True while every setting has its default value. */
function hasDefaultSettings(): boolean {
  const current = sanitizeSettings(useSettingsStore.getState());

  return JSON.stringify(current) === JSON.stringify(sanitizeSettings(DEFAULT_SETTINGS));
}

/** Describes a checked file. Only parts that replace nothing are chosen from the start. */
function describeImport(fileName: string, backup: Backup): PendingImport {
  const current = useGameStore.getState();
  const newGames = missingGames(useHistoryStore.getState().entries, backup.history).length;
  const isSameGame = backup.game?.game.id === current.game.id;
  const replaceEffect = isSameGame
    ? "Replaces the same game on the board."
    : "Replaces the game on the board, which goes to the history as unfinished.";

  return {
    fileName,
    backup,
    newGames,
    gameEffect: isRunning(current) ? replaceEffect : "",
    choice: {
      history: newGames > 0,
      game: backup.game !== null && !isRunning(current),
      settings: backup.settings !== null && hasDefaultSettings(),
    },
  };
}

/** Logic of the export and import dialog. `onImport` returns false when there is no room. */
export function useTransfer(onImport: (backup: Backup, choice: ImportChoice) => boolean): Transfer {
  const [message, setMessage] = useState<TransferMessage | null>(null);
  const [pending, setPending] = useState<PendingImport | null>(null);
  const [canShare] = useState(canShareFiles);

  const succeed = (text: string) => setMessage({ text, isError: false });
  const fail = (text: string) => setMessage({ text, isError: true });

  return {
    message,
    pending,
    canShare,

    download: () => {
      const url = URL.createObjectURL(new Blob([currentBackup()], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${backupName(new Date())}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_URL_MS);
      succeed(`${link.download} goes to the downloads of this device.`);
    },

    share: async () => {
      setMessage(null);

      try {
        await navigator.share({ files: [shareableFile(currentBackup())] });
      } catch (error) {
        const isCancelled = error instanceof DOMException && error.name === "AbortError";

        if (!isCancelled) fail("Sharing did not work here. Use Export instead.");
      }
    },

    read: async (file) => {
      setMessage(null);

      if (file.size > IMPORT_MAX_BYTES) {
        fail("This file is too large for an export of Hive.");

        return;
      }

      const text = await file.text().catch(() => null);

      if (text === null) {
        fail("This file could not be read.");

        return;
      }

      const parsed = parseBackup(text);

      if ("error" in parsed) fail(parsed.error);
      else setPending(describeImport(file.name, parsed.backup));
    },

    choose: (patch) =>
      setPending((current) => current && { ...current, choice: { ...current.choice, ...patch } }),

    confirm: () => {
      if (!pending) return;

      setPending(null);

      if (onImport(pending.backup, pending.choice)) succeed("The import is finished.");
      else fail("There is not enough storage for these games. Nothing was imported.");
    },

    cancel: () => setPending(null),
  };
}
