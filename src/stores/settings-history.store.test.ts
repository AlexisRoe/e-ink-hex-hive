import { historyResultText } from "@/features/dialogs/result-text.utils";
import { sanitizeHistory, visibleHistory, winStats } from "./history.store";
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
