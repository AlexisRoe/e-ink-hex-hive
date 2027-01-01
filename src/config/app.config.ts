/** How often an open app checks for a new version while online, in milliseconds. */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/** Debounce for re-layout after the window is resized, in milliseconds. */
export const RESIZE_DEBOUNCE_MS = 150;

/** Maximum length of a player name. */
export const NAME_MAX_LENGTH = 16;

/** Choices for the turns between two automatic screen refreshes; 0 turns them off. */
export const AUTO_REFRESH_TURNS = [0, 5, 10, 20] as const;

/** One of {@link AUTO_REFRESH_TURNS}. */
export type AutoRefreshTurns = (typeof AUTO_REFRESH_TURNS)[number];

/** Patterns for the board behind the hive. */
export const BOARD_BACKGROUNDS = ["plain", "honeycomb", "dots", "meadow", "waves"] as const;

/** One of {@link BOARD_BACKGROUNDS}. */
export type BoardBackground = (typeof BOARD_BACKGROUNDS)[number];

/** How long the screen stays black, then white, during a refresh, in milliseconds. */
export const REFRESH_FRAME_MS = 250;

/** Shortest time between two redraws while panning or pinching, in milliseconds. */
export const PAN_FRAME_MS = 120;

/** How long a stack must be held to show its contents, in milliseconds. */
export const HOLD_MS = 500;

/** Finger movement up to this many pixels still counts as a tap. */
export const TAP_TOLERANCE_PX = 12;

/** Choices for the thinking time per player in minutes; 0 turns the chess clock off. */
export const CLOCK_MINUTES = [0, 10, 20, 30, 60] as const;

/** One of {@link CLOCK_MINUTES}. */
export type ClockMinutes = (typeof CLOCK_MINUTES)[number];

/** One minute in milliseconds. */
export const MINUTE_MS = 60 * 1000;

/** Step in which a running chess clock is saved and, in the last minute, shown, in milliseconds. */
export const CLOCK_STEP_MS = 10 * 1000;

/** Time a player gets back when a loss on time is undone, in milliseconds. */
export const CLOCK_UNDO_MS = MINUTE_MS;

/** Newest games in the history that keep their moves for a replay; older ones keep only the result. */
export const HISTORY_REPLAYS_MAX = 100;

/** Longest game, in turns, that keeps its moves in the history. */
export const REPLAY_TURNS_MAX = 500;

/** Largest file the import reads, in bytes; about what a browser stores for the app. */
export const IMPORT_MAX_BYTES = 5 * 1024 * 1024;

/** How long an exported file stays available to the browser's download, in milliseconds. */
export const DOWNLOAD_URL_MS = MINUTE_MS;
