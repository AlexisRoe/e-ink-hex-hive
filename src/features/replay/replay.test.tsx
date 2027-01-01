import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "@/app/app.component";
import { MINUTE_MS } from "@/config/app.config";
import { NO_EXPANSIONS } from "@/engine/hive.constants";
import type { Move } from "@/engine/hive.types";
import { type HistoryEntry, useHistoryStore } from "@/stores/history.store";
import { gameState, loadGame, OPENING, SAMPLE_GAMES } from "@/test/game.utils";
import { passTime } from "@/test/time.utils";
import { replayMessage, replayOfEntry, replayPositions } from "./replay.utils";

const MOVES = SAMPLE_GAMES.whiteWins;

const entry = (patch: Partial<HistoryEntry> = {}): HistoryEntry => ({
  n: 1,
  gameId: 1,
  end: 1798300000000,
  names: ["Ann", "Ben"],
  how: "surrounded",
  outcome: 0,
  turns: MOVES.length,
  moves: MOVES,
  expansions: NO_EXPANSIONS,
  ...patch,
});

const view = () => screen.getByRole("region", { name: "Replay" });
const panel = (name: "White" | "Black") => within(view()).getByRole("region", { name });
const press = (name: string, player: "White" | "Black" = "White") =>
  fireEvent.click(within(panel(player)).getByRole("button", { name }));
const counter = () => within(panel("White")).getByTestId("turn").textContent;
const spaces = () => view().querySelectorAll("[data-space]").length;

function openHistory() {
  const white = screen.getByRole("region", { name: "White" });
  fireEvent.click(within(white).getByRole("button", { name: "Menu" }));
  fireEvent.click(screen.getByRole("button", { name: "History" }));
}

/** Renders the app with `entries` and starts the replay of game 1. */
function openReplay(entries = [entry()]) {
  useHistoryStore.setState({ entries });
  render(<App />);
  openHistory();
  fireEvent.click(screen.getByRole("button", { name: "Replay game 1" }));
}

describe("replay", () => {
  it("is offered only for games whose moves are known", () => {
    const { moves, expansions, ...old } = entry({ n: 2, gameId: 2 });
    useHistoryStore.setState({ entries: [entry(), old] });
    render(<App />);
    openHistory();
    expect(screen.getAllByRole("button", { name: /^Replay game/ })).toHaveLength(1);
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(replayOfEntry(old)).toBeNull();
  });

  it("steps through the turns from both sides of the table", () => {
    openReplay();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(counter()).toBe("0 / 27");
    expect(within(panel("White")).getByRole("button", { name: "Back" })).toBeDisabled();
    press("Forward");
    press("Forward", "Black");
    expect(counter()).toBe("2 / 27");
    expect(spaces()).toBe(2);
    expect(
      within(panel("Black")).getByRole("button", { name: "Soldier ant, 2 left" }),
    ).toBeDisabled();
    press("Back");
    expect(counter()).toBe("1 / 27");
    press("Last position");
    expect(counter()).toBe("27 / 27");
    expect(panel("White")).toHaveTextContent("Replay. Ann won");
    expect(within(view()).getByTestId("last-origin")).toBeInTheDocument();
    expect(within(panel("White")).getByRole("button", { name: "Forward" })).toBeDisabled();
    press("First position");
    expect(spaces()).toBe(0);
  });

  it("follows the keys and returns to the history with the same filter", () => {
    openReplay();
    fireEvent.keyDown(document, { key: "End" });
    fireEvent.keyDown(document, { key: "ArrowLeft" });
    expect(counter()).toBe("26 / 27");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Replay" })).toBeNull();
    fireEvent.click(screen.getByLabelText("Show all games"));
    fireEvent.click(screen.getByRole("button", { name: "Replay game 1" }));
    press("Close");
    expect(screen.getByRole("dialog", { name: "Game history" })).toBeInTheDocument();
    expect(screen.getByLabelText("Show all games")).toBeChecked();
  });

  it("leaves the running game and its clock alone", () => {
    vi.useFakeTimers();
    loadGame(OPENING, { clock: { limit: 10 * MINUTE_MS, used: [0, 0] } });
    openReplay();
    const before = gameState().game;
    press("Last position");
    passTime(5 * MINUTE_MS);
    expect(gameState().game).toEqual(before);
    press("Close");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    passTime(MINUTE_MS);
    expect(gameState().game.clock?.used[0]).toBe(MINUTE_MS);
    vi.useRealTimers();
  });

  it("starts from the result of a game", () => {
    loadGame(MOVES);
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Replay" }));
    press("Last position");
    expect(panel("White")).toHaveTextContent("Replay. White won");
    press("Close");
    expect(screen.getByRole("dialog", { name: "White wins" })).toBeInTheDocument();
  });

  it("plays games with expansion tiles", () => {
    const moves: Move[] = [
      ["p", "M", "0,0"],
      ["p", "L", "1,0"],
    ];
    const expansions = { M: true, L: true, P: false };
    openReplay([entry({ moves, expansions, turns: 2 })]);
    press("Last position");
    expect(counter()).toBe("2 / 2");
    expect(within(panel("White")).getByRole("button", { name: "Mosquito, 0 left" })).toBeDisabled();
    expect(within(panel("White")).queryByRole("button", { name: /Pillbug/ })).toBeNull();
  });

  it("stops at an illegal move and says so", () => {
    const moves: Move[] = [
      ["p", "A", "0,0"],
      ["p", "A", "9,9"],
    ];
    const game = replayOfEntry(entry({ moves, turns: 2 }));

    if (!game) return expect.unreachable("the moves are known");

    expect(replayPositions(game)).toHaveLength(2);
    expect(replayMessage(game, 1, 1)).toBe("Replay. The rest cannot be read.");
  });

  it("repaints only what a step changes", () => {
    openReplay();
    press("Forward");
    press("Forward");
    const observer = new MutationObserver(() => {});
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
    const transform = within(view()).getByTestId("view").getAttribute("transform");
    press("Forward");
    const records = observer.takeRecords();
    const targets = records.map(({ target }) =>
      target instanceof Element ? target : (target.parentElement as Element),
    );
    expect(targets.length).toBeGreaterThan(0);
    expect(targets.every((target) => view().contains(target))).toBe(true);

    // Black's tray, the first tile and everything else in White's tray stay as they are.
    const untouched = [
      ...panel("Black").querySelectorAll(".tray, .msg, .toolbar"),
      ...panel("White").querySelectorAll(
        '.msg, .toolbar, .tray-tile:not([aria-label^="Soldier ant"])',
      ),
      ...view().querySelectorAll('[data-space="0,0"]'),
    ];
    expect(untouched.length).toBeGreaterThan(8);
    expect(targets.some((target) => untouched.some((part) => part.contains(target)))).toBe(false);
    expect(within(view()).getByTestId("view")).toHaveAttribute("transform", transform);
  });

  it("shows the contents of a stack", () => {
    vi.spyOn(Element.prototype, "setPointerCapture").mockReturnValue(undefined);
    const moves = SAMPLE_GAMES.stack;
    openReplay([entry({ moves, turns: moves.length })]);
    press("Last position");
    const [, x = 0, y = 0, scale = 1] = (
      within(view())
        .getByTestId("view")
        .getAttribute("transform")
        ?.match(/translate\((\S+) (\S+)\) scale\((\S+)\)/) ?? []
    ).map(Number);
    const at = { clientX: x + -86.6 * scale, clientY: y + -150 * scale };
    const board = within(view()).getByRole("img", { name: "Hive board" });

    for (const type of ["pointerdown", "pointerup"]) {
      act(
        () =>
          void board.dispatchEvent(
            new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: "touch", ...at }),
          ),
      );
    }

    expect(within(view()).getByRole("region", { name: "Stack" })).toHaveTextContent("White beetle");
    press("Back");
    expect(screen.queryByRole("region", { name: "Stack" })).toBeNull();
    vi.restoreAllMocks();
  });
});
