import { MINUTE_MS } from "@/config/app.config";
import { GAME_STORAGE_KEY } from "@/storage/storage.constants";
import { gameState, loadGame, OPENING, SAMPLE_GAMES } from "@/test/game.utils";
import { gameOutcome } from "./game.store";
import { useHistoryStore } from "./history.store";
import { DEFAULT_SETTINGS, useSettingsStore } from "./settings.store";

const history = () => useHistoryStore.getState().entries;
const saved = () => JSON.parse(localStorage.getItem(GAME_STORAGE_KEY) ?? "null");

describe("playing", () => {
  it("saves every move and ignores illegal ones", () => {
    gameState().play(["p", "A", "0,0"]);
    gameState().play(["p", "A", "5,5"]);
    expect(gameState().position.turn).toBe(1);
    expect(saved().moves).toEqual([["p", "A", "0,0"]]);
  });

  it("records a win once and accepts no more moves", () => {
    const last = SAMPLE_GAMES.whiteWins.at(-1);
    loadGame(SAMPLE_GAMES.whiteWins.slice(0, -1));

    if (last) gameState().play(last);

    expect(gameOutcome(gameState())).toBe(0);
    expect(history()).toMatchObject([{ n: 1, how: "surrounded", outcome: 0, turns: 27 }]);
    gameState().play(["x"]);
    gameState().load();
    expect(gameState().game.moves).toHaveLength(27);
    expect(history()).toHaveLength(1);
  });

  it("recognises a draw", () => {
    loadGame(SAMPLE_GAMES.draw);
    expect(history()).toMatchObject([{ outcome: "draw" }]);
  });
});

describe("undo", () => {
  it.each(["whiteWins", "draw", "mustPass", "stack"] as const)("walks back through %s", (name) => {
    const moves = SAMPLE_GAMES[name];
    loadGame(moves.slice(0, -1));
    const before = gameState().position;
    loadGame(moves);
    gameState().undo();
    expect(gameState().position).toEqual(before);
  });

  it("takes back a pass", () => {
    loadGame(SAMPLE_GAMES.mustPass);
    const before = gameState().position;
    gameState().play(["x"]);
    expect(gameState().position.turn).toBe(1);
    gameState().undo();
    expect(gameState().position).toEqual(before);
  });

  it("removes the result of an undone win from the history", () => {
    loadGame(SAMPLE_GAMES.whiteWins);
    expect(history()).toHaveLength(1);
    gameState().undo();
    expect(history()).toEqual([]);
    expect(gameOutcome(gameState())).toBeNull();
  });

  it("takes back a resignation before any move", () => {
    loadGame(OPENING);
    gameState().resign(0);
    expect(history()).toMatchObject([{ how: "resigned", outcome: 1 }]);
    gameState().undo();
    expect(gameState().game).toMatchObject({ resigned: null, recorded: false, moves: OPENING });
    expect(history()).toEqual([]);
  });

  it("does nothing at the start", () => {
    gameState().undo();
    expect(gameState().game.moves).toEqual([]);
  });
});

describe("new game", () => {
  it("keeps an unfinished game in the history", () => {
    loadGame(OPENING);
    gameState().startNew();
    expect(history()).toMatchObject([{ how: "unfinished", outcome: null, turns: 4 }]);
    expect(gameState().game.moves).toEqual([]);
  });

  it("does not record an empty or an already recorded game", () => {
    gameState().startNew();
    expect(history()).toEqual([]);
    loadGame(SAMPLE_GAMES.draw);
    gameState().startNew();
    expect(history()).toHaveLength(1);
  });

  it("cannot be resigned before the first move", () => {
    gameState().resign(0);
    expect(gameState().game.resigned).toBeNull();
  });
});

describe("loading", () => {
  it("drops everything from the first illegal move on", () => {
    loadGame([...OPENING, ["m", "0,0", "0,1"], ["p", "S", "3,0"]], { recorded: true });
    expect(gameState().game).toMatchObject({ moves: OPENING, recorded: false });
  });

  it.each([
    "not json",
    "null",
    "[]",
    '{"id":1}',
    '{"id":1,"names":["a","b"],"moves":[["p","Z","0,0"]],"resigned":null,"recorded":false}',
  ])("starts a new game for %s", (raw) => {
    localStorage.setItem(GAME_STORAGE_KEY, raw);
    gameState().load();
    expect(gameState().game.moves).toEqual([]);
    expect(saved().moves).toEqual([]);
  });

  it("loads games saved before the expansion tiles", () => {
    const { expansions: _, ...old } = { ...gameState().game, moves: OPENING };
    localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(old));
    gameState().load();
    expect(gameState().game.moves).toEqual(OPENING);
    expect(gameState().game.expansions).toEqual({ M: false, L: false, P: false });
  });

  it("keeps the expansion tiles of a game on load and undo", () => {
    const expansions = { M: false, L: false, P: true };
    loadGame([["p", "P", "0,0"], ...OPENING.slice(1, 2)], { expansions });
    expect(gameState().game.moves).toHaveLength(2);
    gameState().undo();
    expect(gameState().game).toMatchObject({ expansions, moves: [["p", "P", "0,0"]] });
    loadGame([["p", "P", "0,0"]]);
    expect(gameState().game.moves).toEqual([]);
  });

  it("renames players in the running game", () => {
    loadGame(OPENING);
    gameState().renamePlayers(["Ann", "Ben"]);
    expect(saved()).toMatchObject({ names: ["Ann", "Ben"], moves: OPENING });
  });
});

describe("chess clock", () => {
  const LIMIT = 10 * MINUTE_MS;
  const withClock = (white = 0, black = 0) =>
    loadGame(OPENING, { clock: { limit: LIMIT, used: [white, black] } });
  const used = () => gameState().game.clock?.used;

  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    gameState().pauseClock();
    vi.useRealTimers();
  });

  it("comes with a new game only when it is switched on", () => {
    gameState().startNew();
    expect(saved()).not.toHaveProperty("clock");
    useSettingsStore.getState().save({ ...DEFAULT_SETTINGS, clockMinutes: 10 });
    gameState().startNew();
    expect(saved().clock).toEqual({ limit: LIMIT, used: [0, 0] });
  });

  it("charges the player on turn and goes on with the other one", () => {
    withClock();
    gameState().resumeClock();
    vi.advanceTimersByTime(4000);
    gameState().play(["m", "-1,0", "-1,1"]);
    expect(saved().clock.used).toEqual([4000, 0]);
    vi.advanceTimersByTime(3000);
    gameState().resumeClock();
    gameState().tickClock();
    expect(used()).toEqual([4000, 3000]);
  });

  it("loses no time to an illegal move", () => {
    withClock();
    gameState().resumeClock();
    vi.advanceTimersByTime(4000);
    gameState().play(["m", "0,0", "5,5"]);
    vi.advanceTimersByTime(1000);
    gameState().tickClock();
    expect(used()).toEqual([5000, 0]);
  });

  it("stands still while paused", () => {
    withClock();
    gameState().resumeClock();
    vi.advanceTimersByTime(1000);
    gameState().pauseClock();
    vi.advanceTimersByTime(60_000);
    gameState().pauseClock();
    gameState().resumeClock();
    vi.advanceTimersByTime(1000);
    gameState().pauseClock();
    expect(saved().clock.used).toEqual([2000, 0]);
  });

  it("does not run before the first move", () => {
    loadGame([], { clock: { limit: LIMIT, used: [0, 0] } });
    gameState().resumeClock();
    vi.advanceTimersByTime(5000);
    gameState().play(["p", "A", "0,0"]);
    expect(used()).toEqual([0, 0]);
  });

  it("lets the player lose whose time is up, even when they tap a move late", () => {
    withClock(LIMIT - 1000);
    gameState().resumeClock();
    vi.advanceTimersByTime(2000);
    gameState().play(["m", "-1,0", "-1,1"]);
    expect(gameState().game.moves).toEqual(OPENING);
    expect(gameOutcome(gameState())).toBe(1);
    expect(history()).toMatchObject([{ how: "time", outcome: 1 }]);
    gameState().load();
    expect(history()).toHaveLength(1);
  });

  it("gives one minute back when a loss on time is undone", () => {
    withClock(LIMIT - 1000);
    gameState().resumeClock();
    vi.advanceTimersByTime(2000);
    gameState().undo();
    expect(gameOutcome(gameState())).toBe(1);
    gameState().undo();
    expect(gameOutcome(gameState())).toBeNull();
    expect(gameState().game.moves).toEqual(OPENING);
    expect(used()).toEqual([LIMIT - MINUTE_MS, 0]);
    expect(history()).toEqual([]);
  });

  it("keeps the used time when a move is undone", () => {
    withClock(2000, 3000);
    gameState().resumeClock();
    vi.advanceTimersByTime(1000);
    gameState().undo();
    expect(gameState().game.moves).toHaveLength(OPENING.length - 1);
    expect(used()).toEqual([3000, 3000]);
  });

  it.each([
    "broken",
    null,
    { limit: LIMIT },
    { limit: LIMIT, used: [0, -1] },
    { limit: LIMIT, used: [LIMIT + 1, 0] },
    { limit: 1, used: [0, 0] },
    { limit: 1e12, used: [0, 0] },
  ])("drops the invalid clock %j but keeps the game", (clock) => {
    loadGame(OPENING, { clock: clock as never });
    expect(gameState().game.moves).toEqual(OPENING);
    expect(gameState().game).not.toHaveProperty("clock");
  });
});
