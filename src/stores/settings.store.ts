import { create } from "zustand";
import {
  AUTO_REFRESH_TURNS,
  type AutoRefreshTurns,
  BOARD_BACKGROUNDS,
  type BoardBackground,
  CLOCK_MINUTES,
  type ClockMinutes,
  NAME_MAX_LENGTH,
} from "@/config/app.config";
import { BLACK, NO_EXPANSIONS, WHITE } from "@/engine/hive.constants";
import type { Expansions } from "@/engine/hive.types";
import { isObject, isPair, isStr, sanitizeExpansions } from "@/storage/guards.utils";
import { readJson, writeJson } from "@/storage/local-storage.utils";
import { SETTINGS_STORAGE_KEY } from "@/storage/storage.constants";

/** Colour theme of the app. */
export type Theme = "light" | "dark";

/** User preferences. */
export interface SettingsData {
  /** Player names: White, Black. */
  names: [string, string];
  /** Players sit face to face: Black's tray, tiles and dialogs are upside down. */
  flip: boolean;
  /** Colour theme; light by default. */
  theme: Theme;
  /** Turns between two automatic screen refreshes; 0 turns them off. */
  autoRefresh: AutoRefreshTurns;
  /** Pattern behind the hive. */
  background: BoardBackground;
  /** Thinking time per player in minutes, used for new games; 0 turns the chess clock off. */
  clockMinutes: ClockMinutes;
  /** Optional tiles for the next game. */
  expansions: Expansions;
}

/** Default name per player, used when a name is left empty. */
export const DEFAULT_NAMES: readonly [string, string] = ["White", "Black"];

/** Default settings for a new installation. */
export const DEFAULT_SETTINGS: Readonly<SettingsData> = {
  names: ["White", "Black"],
  flip: true,
  theme: "light",
  autoRefresh: 0,
  background: "honeycomb",
  clockMinutes: 0,
  expansions: NO_EXPANSIONS,
};

/**
 * Validates stored settings field by field; missing or invalid fields fall back
 * to their defaults so a new field never resets the others.
 */
export function sanitizeSettings(value: unknown): SettingsData {
  const stored = isObject(value) ? value : {};
  const names = isPair(stored.names, (name): name is string => isStr(name, NAME_MAX_LENGTH))
    ? stored.names
    : DEFAULT_SETTINGS.names;

  return {
    names: [names[WHITE] || DEFAULT_NAMES[WHITE], names[BLACK] || DEFAULT_NAMES[BLACK]],
    flip: typeof stored.flip === "boolean" ? stored.flip : DEFAULT_SETTINGS.flip,
    theme: stored.theme === "dark" ? "dark" : "light",
    autoRefresh:
      AUTO_REFRESH_TURNS.find((turns) => turns === stored.autoRefresh) ??
      DEFAULT_SETTINGS.autoRefresh,
    background:
      BOARD_BACKGROUNDS.find((background) => background === stored.background) ??
      DEFAULT_SETTINGS.background,
    clockMinutes:
      CLOCK_MINUTES.find((minutes) => minutes === stored.clockMinutes) ??
      DEFAULT_SETTINGS.clockMinutes,
    expansions: sanitizeExpansions(stored.expansions),
  };
}

/** Settings plus their actions. */
export interface SettingsState extends SettingsData {
  /** Replaces all settings and persists them. */
  save: (data: SettingsData) => void;
}

/** Accepts any stored value; `sanitizeSettings` validates it afterwards. */
const isAnything = (_value: unknown): _value is unknown => true;

/** Loads the settings from localStorage. */
export function loadSettings(): SettingsData {
  return sanitizeSettings(readJson(SETTINGS_STORAGE_KEY, isAnything, null));
}

/** User settings, persisted locally. */
export const useSettingsStore = create<SettingsState>()((set) => ({
  ...loadSettings(),
  save: (data) => {
    const clean = sanitizeSettings(data);
    writeJson(SETTINGS_STORAGE_KEY, clean);
    set(clean);
  },
}));
