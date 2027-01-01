import { act, renderHook } from "@testing-library/react";
import { CLOCK_STEP_MS, MINUTE_MS } from "@/config/app.config";
import { GAME_STORAGE_KEY } from "@/storage/storage.constants";
import { gameState, loadGame, OPENING } from "@/test/game.utils";
import { passTime } from "@/test/time.utils";
import { useChessClock } from "./chess-clock.hook";

const LIMIT = 10 * MINUTE_MS;

let visibility: DocumentVisibilityState;

beforeEach(() => {
  vi.useFakeTimers();
  visibility = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
  loadGame(OPENING, { clock: { limit: LIMIT, used: [0, 0] } });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const savedUsed = () => JSON.parse(localStorage.getItem(GAME_STORAGE_KEY) ?? "").clock.used;
const show = (state: DocumentVisibilityState) =>
  act(() => {
    visibility = state;
    document.dispatchEvent(new Event("visibilitychange"));
  });

it("saves every ten seconds, not more often", () => {
  renderHook(() => useChessClock(false));
  const write = vi.spyOn(Storage.prototype, "setItem");
  passTime(CLOCK_STEP_MS - 1);
  expect(write).not.toHaveBeenCalled();
  passTime(1);
  expect(savedUsed()).toEqual([CLOCK_STEP_MS, 0]);
  passTime(5 * CLOCK_STEP_MS);
  expect(write).toHaveBeenCalledTimes(6);
  expect(savedUsed()).toEqual([6 * CLOCK_STEP_MS, 0]);
});

it("pauses while a dialog is open", () => {
  const { rerender } = renderHook(({ paused }) => useChessClock(paused), {
    initialProps: { paused: false },
  });
  passTime(3000);
  rerender({ paused: true });
  passTime(MINUTE_MS);
  expect(savedUsed()).toEqual([3000, 0]);
  rerender({ paused: false });
  passTime(CLOCK_STEP_MS - 3000);
  expect(savedUsed()).toEqual([CLOCK_STEP_MS, 0]);
});

it("saves at once and pauses while the app is hidden", () => {
  renderHook(() => useChessClock(false));
  passTime(3000);
  show("hidden");
  expect(savedUsed()).toEqual([3000, 0]);
  passTime(MINUTE_MS);
  show("visible");
  passTime(1000);
  act(() => void window.dispatchEvent(new Event("pagehide")));
  expect(savedUsed()).toEqual([4000, 0]);
});

it("does not count the time the app was closed", () => {
  const { unmount } = renderHook(() => useChessClock(false));
  passTime(3000);
  unmount();
  passTime(MINUTE_MS);
  act(() => gameState().load());
  renderHook(() => useChessClock(false));
  passTime(CLOCK_STEP_MS - 3000);
  expect(savedUsed()).toEqual([CLOCK_STEP_MS, 0]);
});

it("charges the other player after a move and stops at the end of the game", () => {
  renderHook(() => useChessClock(false));
  passTime(4000);
  act(() => gameState().play(["m", "-1,0", "-1,1"]));
  passTime(CLOCK_STEP_MS);
  expect(savedUsed()).toEqual([4000, CLOCK_STEP_MS]);
  act(() => gameState().resign(0));
  passTime(MINUTE_MS);
  expect(savedUsed()).toEqual([4000, CLOCK_STEP_MS]);
  expect(gameState().clockSince).toBeNull();
});

it("starts with the first move", () => {
  loadGame([], { clock: { limit: LIMIT, used: [0, 0] } });
  renderHook(() => useChessClock(false));
  passTime(MINUTE_MS);
  act(() => gameState().play(["p", "A", "0,0"]));
  passTime(CLOCK_STEP_MS);
  expect(savedUsed()).toEqual([0, CLOCK_STEP_MS]);
});
