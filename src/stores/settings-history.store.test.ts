import { HISTORY_REPLAYS_MAX, REPLAY_TURNS_MAX } from "@/config/app.config";
import { NO_EXPANSIONS } from "@/engine/hive.constants";
import type { Move } from "@/engine/hive.types";
import { historyResultText } from "@/features/dialogs/result-text.utils";
import {
  type HistoryEntry,
  limitReplays,
  sanitizeHistory,
  useHistoryStore,
  visibleHistory,
  winStats,
} from "./history.store";
import {
  DEFAULT_SETTINGS,
  loadSettings,
  sanitizeSettings,
  useSettingsStore,
} from "./settings.store";

const ENTRY = {
  n: 1,
  gameId: 1,
  end: 2,
  names: ["Ann", "Ben"] as [string, string],
  how: "surrounded" as const,
  outcome: 0 as const,
  turns: 20,
};

describe("settings", () => {
  it("replaces only invalid fields by their defaults", () => {
    expect(
      sanitizeSettings({ names: ["Ann", ""], flip: "yes", theme: "dark", autoRefresh: 7 }),
    ).toEqual({ ...DEFAULT_SETTINGS, names: ["Ann", "Black"], theme: "dark" });
    expect(sanitizeSettings({ clockMinutes: 30 }).clockMinutes).toBe(30);
    expect(sanitizeSettings({ clockMinutes: 7 }).clockMinutes).toBe(0);
    expect(sanitizeSettings("broken")).toEqual(DEFAULT_SETTINGS);
  });

  it("checks every expansion tile on its own", () => {
    const expansions = { M: true, L: "yes", X: true };
    expect(sanitizeSettings({ expansions }).expansions).toEqual({ M: true, L: false, P: false });
    expect(sanitizeSettings({ expansions: [true] }).expansions).toEqual({
      M: false,
      L: false,
      P: false,
    });
  });

  it("saves and loads", () => {
    useSettingsStore.getState().save({ ...DEFAULT_SETTINGS, flip: false, autoRefresh: 10 });
    expect(loadSettings()).toEqual({ ...DEFAULT_SETTINGS, flip: false, autoRefresh: 10 });
  });
});

describe("history", () => {
  it("drops invalid entries", () => {
    const broken = [
      { ...ENTRY, outcome: null },
      { ...ENTRY, how: "unfinished" },
      { ...ENTRY, names: ["Ann"] },
      { ...ENTRY, turns: -1 },
      null,
    ];
    expect(sanitizeHistory([ENTRY, ...broken])).toEqual([ENTRY]);
    expect(sanitizeHistory({})).toEqual([]);
  });

  it("keeps wins on time, which have no draw", () => {
    const onTime = { ...ENTRY, how: "time" as const };
    expect(sanitizeHistory([onTime, { ...onTime, outcome: "draw" }])).toEqual([onTime]);
    expect(visibleHistory([onTime], false)).toEqual([]);
    expect(historyResultText(onTime)).toBe("Ann won on time");
  });

  it("counts wins and draws", () => {
    const entries = [
      ENTRY,
      { ...ENTRY, outcome: "draw" as const },
      { ...ENTRY, how: "resigned" as const, outcome: 1 as const },
      { ...ENTRY, how: "unfinished" as const, outcome: null },
    ];
    expect(winStats(entries)).toEqual({ wins: [1, 1], draws: 1 });
    expect(visibleHistory(entries, false)).toHaveLength(2);
    expect(visibleHistory(entries, true)).toHaveLength(4);
  });
});

describe("moves in the history", () => {
  const MOVES: Move[] = [["p", "Q", "0,0"]];
  const played = (gameId: number, patch: Partial<HistoryEntry> = {}): HistoryEntry => ({
    ...ENTRY,
    n: gameId,
    gameId,
    end: gameId,
    turns: 1,
    moves: MOVES,
    expansions: NO_EXPANSIONS,
    ...patch,
  });
  const history = () => useHistoryStore.getState();

  it("are dropped alone when they are damaged", () => {
    const { moves, expansions, ...result } = played(1);
    expect(sanitizeHistory([played(1), result])).toEqual([played(1), result]);

    for (const patch of [
      { moves: [["p", "Z", "0,0"]] },
      { moves: "x" },
      { moves: [] },
      { moves: [...MOVES, ...MOVES] },
      { expansions: undefined },
      { expansions: { M: true, L: false } },
      { expansions: { M: 1, L: 0, P: 0 } },
    ]) {
      expect(sanitizeHistory([{ ...played(1), ...patch }])).toEqual([result]);
    }
  });

  it("are kept for the newest games that are not too long", () => {
    const games = Array.from({ length: HISTORY_REPLAYS_MAX + 2 }, (_, i) => played(i + 1));
    const limited = limitReplays(games);
    expect(limited).toHaveLength(games.length);
    expect(limited.map((entry) => entry.moves !== undefined).indexOf(true)).toBe(2);
    const long = played(1, { moves: Array(REPLAY_TURNS_MAX + 1).fill(["x"]) });
    expect(limitReplays([long])[0]).not.toHaveProperty("moves");
  });

  it("make room for the results when the storage is full", () => {
    const setItem = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
      this: Storage,
      key,
      value,
    ) {
      if (value.includes("moves")) throw new DOMException("full", "QuotaExceededError");

      setItem.call(this, key, value);
    });
    history().add(played(1));
    spy.mockRestore();
    expect(history().entries).toHaveLength(1);
    expect(history().entries[0]).not.toHaveProperty("moves");
    expect(sanitizeHistory(JSON.parse(localStorage.getItem("hive_history_v1") ?? ""))).toEqual(
      history().entries,
    );
  });

  it("has one entry per game, and a result is never replaced by an unfinished game", () => {
    const unfinished = { how: "unfinished", outcome: null } as const;
    history().add(played(1, unfinished));
    history().add(played(1));
    history().add(played(1, unfinished));
    expect(history().entries.map(({ how }) => how)).toEqual(["surrounded"]);
  });

  it("merges by game, orders by end and numbers again", () => {
    history().add(played(5));
    expect(
      history().merge([played(9), played(2), played(5, { names: ["X", "Y"] }), played(2)]),
    ).toBe(true);
    expect(history().entries.map(({ n, gameId }) => [n, gameId])).toEqual([
      [1, 2],
      [2, 5],
      [3, 9],
    ]);
    expect(history().entries[1]?.names).toEqual(["Ann", "Ben"]);
  });
});
