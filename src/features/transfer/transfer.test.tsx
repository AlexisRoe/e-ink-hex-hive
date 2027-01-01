import { fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "@/app/app.component";
import { IMPORT_MAX_BYTES, MINUTE_MS } from "@/config/app.config";
import { NO_EXPANSIONS } from "@/engine/hive.constants";
import { createGame } from "@/stores/game.store";
import { type HistoryEntry, useHistoryStore } from "@/stores/history.store";
import { DEFAULT_SETTINGS, useSettingsStore } from "@/stores/settings.store";
import { gameState, loadGame, OPENING, SAMPLE_GAMES } from "@/test/game.utils";
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  backupName,
  createBackup,
  parseBackup,
} from "./backup.utils";

const entry = (gameId: number, patch: Partial<HistoryEntry> = {}): HistoryEntry => ({
  n: gameId,
  gameId,
  end: gameId * 1000,
  names: ["Ann", "Ben"],
  how: "surrounded",
  outcome: 0,
  turns: SAMPLE_GAMES.whiteWins.length,
  moves: SAMPLE_GAMES.whiteWins,
  expansions: NO_EXPANSIONS,
  ...patch,
});

const GAME = { ...createGame(["Ann", "Ben"], 77), moves: OPENING };
const SETTINGS = { ...DEFAULT_SETTINGS, names: ["Ann", "Ben"], theme: "dark" };

/** Text of an export with some fields replaced. */
const exportText = (patch: Record<string, unknown> = {}) =>
  JSON.stringify({
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    game: GAME,
    history: [entry(1), entry(2)],
    settings: SETTINGS,
    ...patch,
  });

/** Content of a file that must be accepted. */
function accepted(text: string) {
  const parsed = parseBackup(text);

  if ("error" in parsed) throw new Error(parsed.error);

  return parsed.backup;
}

describe("reading an export", () => {
  it("reads what was written", () => {
    loadGame(OPENING);
    const history = [entry(1), entry(2)];
    const backup = accepted(createBackup(gameState(), history, DEFAULT_SETTINGS));
    expect(backup.game?.game).toEqual(gameState().game);
    expect(backup.game?.position).toEqual(gameState().position);
    expect(backup.history).toEqual(history);
    expect(backup.settings).toEqual(DEFAULT_SETTINGS);
  });

  it.each([
    "",
    "no json",
    "null",
    "[]",
    "{}",
    "[".repeat(200_000),
    exportText({ format: "chess" }),
    exportText({ version: "1" }),
    exportText({ version: 0 }),
  ])("refuses a foreign file %#", (text) => {
    expect(parseBackup(text)).toEqual({ error: "This is not an export of Hive." });
  });

  it("refuses newer and empty files", () => {
    expect(parseBackup(exportText({ version: BACKUP_VERSION + 1 }))).toEqual({
      error: expect.stringContaining("newer version"),
    });
    expect(parseBackup(exportText({ game: null, history: "x", settings: 5 }))).toEqual({
      error: expect.stringContaining("nothing"),
    });
  });

  it("drops a game that is broken or already over and cuts illegal moves", () => {
    const game = (patch: object) => accepted(exportText({ game: { ...GAME, ...patch } })).game;
    expect(game({ moves: "x" })).toBeNull();
    expect(game({ names: ["Ann", { toString: 1 }] })).toBeNull();
    expect(game({ moves: [["p", "A", "5,5"]] })).toBeNull();
    expect(game({ moves: SAMPLE_GAMES.whiteWins })).toBeNull();
    expect(game({ resigned: 1 })).toBeNull();
    expect(game({ moves: [...OPENING, ["m", "0,0", "7,7"]] })?.game.moves).toEqual(OPENING);
  });

  it("drops unknown fields and cannot touch prototypes", () => {
    const evil = `{"__proto__":{"polluted":1},"extra":"<b>",`;
    const text = exportText()
      .replace('"game":{', `"game":${evil}`)
      .replace('"history":[{', `"history":[${evil}`)
      .replace('"settings":{', `"settings":${evil}`);
    const { game, history, settings } = accepted(text);

    for (const value of [game?.game, history[0], settings]) {
      expect(value).toBeDefined();
      expect(value).not.toHaveProperty("extra");
      expect(value).not.toHaveProperty("polluted");
      expect(Object.hasOwn(value as object, "__proto__")).toBe(false);
    }

    expect({}).not.toHaveProperty("polluted");
  });

  it("keeps results whose moves are not legal, without the replay", () => {
    const moves = [
      ["p", "A", "0,0"],
      ["p", "A", "9,9"],
    ];
    const [first] = accepted(
      exportText({ history: [entry(1, { turns: 2, moves } as never)] }),
    ).history;
    expect(first).toMatchObject({ gameId: 1, turns: 2 });
    expect(first).not.toHaveProperty("moves");
  });

  it("names the file after the local day", () => {
    expect(backupName(new Date(2027, 0, 1))).toBe("hive-2027-01-01");
  });
});

const dialog = () => screen.getByRole("dialog");
const press = (name: string) => fireEvent.click(within(dialog()).getByRole("button", { name }));

/** Renders the app with the export dialog open. */
function openTransfer() {
  render(<App />);
  const white = screen.getByRole("region", { name: "White" });
  fireEvent.click(within(white).getByRole("button", { name: "Menu" }));
  press("Export / import");
}

/** Chooses a file with this content. */
function pick(text: string, file = new File([text], "hive.json")) {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
}

describe("import", () => {
  it("asks first, then fills an untouched app", async () => {
    openTransfer();
    pick(exportText());
    expect(await screen.findByText("hive.json contains:")).toBeInTheDocument();
    expect(dialog()).toHaveTextContent("2 games in the history");
    expect(dialog()).toHaveTextContent("Running game of Ann and Ben, 4 turns");
    expect(gameState().game.moves).toEqual([]);
    expect(screen.getAllByRole("checkbox").every((box) => (box as HTMLInputElement).checked)).toBe(
      true,
    );
    press("Import");
    expect(screen.getByRole("status")).toHaveTextContent("The import is finished.");
    expect(gameState().game).toMatchObject({ id: 77, moves: OPENING });
    expect(useHistoryStore.getState().entries.map(({ gameId }) => gameId)).toEqual([1, 2]);
    expect(useSettingsStore.getState().theme).toBe("dark");
  });

  it("selects nothing that replaces something, and keeps a replaced game", async () => {
    loadGame(OPENING.slice(0, 2));
    useSettingsStore.getState().save({ ...DEFAULT_SETTINGS, flip: false });
    openTransfer();
    pick(exportText());
    const game = await screen.findByLabelText(/Running game/);
    expect(game).not.toBeChecked();
    expect(screen.getByLabelText(/Settings/)).not.toBeChecked();
    fireEvent.click(game);
    press("Import");
    expect(gameState().game.id).toBe(77);
    expect(useSettingsStore.getState().flip).toBe(false);
    expect(useHistoryStore.getState().entries.map((e) => [e.n, e.gameId, e.how])).toEqual([
      [1, 1, "surrounded"],
      [2, 2, "surrounded"],
      [3, 1000, "unfinished"],
    ]);
  });

  it("adds no game twice", async () => {
    openTransfer();
    pick(exportText({ game: null, settings: null }));
    await screen.findByText("hive.json contains:");
    press("Import");
    pick(exportText({ game: null, settings: null }));
    expect(await screen.findByLabelText(/2 games in the history/)).toBeDisabled();
    expect(within(dialog()).getByRole("button", { name: "Import" })).toBeDisabled();
    press("Cancel");
    expect(useHistoryStore.getState().entries).toHaveLength(2);
  });

  it("applies the settings to an empty game", async () => {
    openTransfer();
    pick(exportText({ game: null, history: [], settings: { ...SETTINGS, clockMinutes: 10 } }));
    await screen.findByText("hive.json contains:");
    press("Import");
    expect(gameState().game).toMatchObject({
      names: ["Ann", "Ben"],
      clock: { limit: 10 * MINUTE_MS },
    });
  });

  it("explains why a file is refused and changes nothing", async () => {
    loadGame(OPENING);
    const before = { ...localStorage };
    openTransfer();
    pick("broken");
    expect(await screen.findByRole("alert")).toHaveTextContent("not an export of Hive");
    const large = new File(["{}"], "large.json");
    const text = vi.spyOn(large, "text");
    Object.defineProperty(large, "size", { value: IMPORT_MAX_BYTES + 1 });
    pick("", large);
    expect(await screen.findByText(/too large/)).toBeInTheDocument();
    expect(text).not.toHaveBeenCalled();
    const unreadable = new File(["{}"], "gone.json");
    vi.spyOn(unreadable, "text").mockRejectedValue(new DOMException("gone", "NotReadableError"));
    pick("", unreadable);
    expect(await screen.findByText(/could not be read/)).toBeInTheDocument();
    expect({ ...localStorage }).toEqual(before);
  });

  it("changes nothing when the history does not fit", async () => {
    openTransfer();
    pick(exportText());
    await screen.findByText("hive.json contains:");
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    press("Import");
    expect(screen.getByRole("alert")).toHaveTextContent("not enough storage");
    expect(useHistoryStore.getState().entries).toEqual([]);
    expect(gameState().game.moves).toEqual([]);
    expect(useSettingsStore.getState().theme).toBe("light");
    setItem.mockRestore();
  });
});

describe("export", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, "canShare");
    Reflect.deleteProperty(navigator, "share");
  });

  it("downloads a file that can be imported again", async () => {
    loadGame(OPENING);
    const create = vi.fn((_blob: Blob) => "blob:export");
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockReturnValue(undefined);
    openTransfer();
    expect(screen.queryByRole("button", { name: "Share export" })).toBeNull();
    press("Export");
    expect(click).toHaveBeenCalledOnce();
    expect(screen.getByRole("status")).toHaveTextContent(`${backupName(new Date())}.json`);
    const text = (await create.mock.calls[0]?.[0].text()) ?? "";
    expect(accepted(text).game?.game.moves).toEqual(OPENING);
  });

  it("shares a text file where that is possible", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { canShare: () => true, share });
    openTransfer();
    press("Share export");
    const file: unknown = share.mock.calls[0]?.[0]?.files?.[0];
    expect(file).toMatchObject({ name: `${backupName(new Date())}.txt`, type: "text/plain" });
    share.mockRejectedValueOnce(new DOMException("closed", "AbortError"));
    press("Share export");
    share.mockRejectedValueOnce(new DOMException("blocked", "NotAllowedError"));
    press("Share export");
    expect(await screen.findByRole("alert")).toHaveTextContent("Use Export instead");
  });
});
