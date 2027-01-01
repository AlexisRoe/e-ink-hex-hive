import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { HOLD_MS } from "@/config/app.config";
import type { Move } from "@/engine/hive.types";
import { type Point, spaceCenter } from "@/features/board/board-view.utils";
import { useSettingsStore } from "@/stores/settings.store";
import { gameState, loadGame, OPENING, SAMPLE_GAMES } from "@/test/game.utils";
import { App } from "./app.component";

const board = () => screen.getByRole("img", { name: "Hive board" });
const panel = (name: "White" | "Black") => screen.getByRole("region", { name });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const tray = (player: "White" | "Black", tile: RegExp) =>
  within(panel(player)).getByRole("button", { name: tile });
/** A tool button in White's panel. */
const tool = (name: string) => within(panel("White")).getByRole("button", { name });
const targets = () =>
  [...document.querySelectorAll("[data-target]")].map((element) =>
    element.getAttribute("data-target"),
  );
const viewTransform = () => screen.getByTestId("view").getAttribute("transform") ?? "";

/** Pixel position of a space, from the view that is drawn. */
function pixel(space: string): Point {
  const [x = 0, y = 0, scale = 1] = (viewTransform().match(/-?[\d.]+/g) ?? []).map(Number);
  const center = spaceCenter(space);

  return { x: center.x * scale + x, y: center.y * scale + y };
}

function pointer(type: string, at: Point, options: PointerEventInit = {}) {
  const init = { pointerId: 1, pointerType: "touch", ...options, clientX: at.x, clientY: at.y };
  fireEvent(board(), new PointerEvent(type, { bubbles: true, ...init }));
}

function tap(space: string) {
  const at = pixel(space);
  pointer("pointerdown", at);
  pointer("pointerup", at);
}

/** Records every DOM change below `element`. */
function watch(element: Element) {
  const observer = new MutationObserver(() => {});
  observer.observe(element, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });

  return () => observer.takeRecords();
}

// jsdom knows no active pointers, so it would refuse to capture them.
beforeEach(() => {
  vi.spyOn(Element.prototype, "setPointerCapture").mockReturnValue(undefined);
});

afterEach(() => vi.restoreAllMocks());

describe("taking turns", () => {
  it("places a tile from the tray", () => {
    render(<App />);
    expect(tray("Black", /Spider/)).toBeDisabled();
    fireEvent.click(tray("White", /Spider, 2 left/));
    expect(panel("White")).toHaveTextContent("Tap a dashed space to place it");
    expect(targets()).toEqual(["0,0"]);
    tap("0,0");
    expect(gameState().game.moves).toEqual([["p", "S", "0,0"]]);
    expect(tray("White", /Spider, 1 left/)).toBeDisabled();
    expect(panel("White")).toHaveTextContent("Black is playing");
    expect(targets()).toEqual([]);
  });

  it("puts a tile back when it is tapped again", () => {
    render(<App />);
    fireEvent.click(tray("White", /Spider/));
    fireEvent.click(tray("White", /Spider/));
    expect(targets()).toEqual([]);
  });

  it("moves a tile and marks where it came from", () => {
    loadGame(OPENING);
    render(<App />);
    tap("-1,0");
    expect(screen.getByTestId("selected-tile")).toBeInTheDocument();
    tap("-1,1");
    expect(gameState().game.moves.at(-1)).toEqual(["m", "-1,0", "-1,1"]);
    expect(screen.getByTestId("last-origin")).toBeInTheDocument();
  });

  it("explains why a tile cannot move", () => {
    loadGame(OPENING);
    render(<App />);
    tap("0,0");
    expect(panel("White")).toHaveTextContent("Pinned: moving it would split the hive");
    tap("1,0");
    expect(panel("White")).toHaveTextContent("Place or move a tile");
  });

  it("asks for the queen first", () => {
    loadGame([
      ["p", "A", "0,0"],
      ["p", "A", "1,0"],
    ]);
    render(<App />);
    tap("0,0");
    expect(panel("White")).toHaveTextContent("Place your queen before you move tiles");
  });

  it("offers only a pass without a legal move", () => {
    loadGame(SAMPLE_GAMES.mustPass);
    render(<App />);
    expect(panel("White")).toHaveTextContent("You have no legal move");
    fireEvent.click(button("Pass"));
    expect(gameState().position.turn).toBe(1);
    fireEvent.click(tool("Undo"));
    expect(button("Pass")).toBeInTheDocument();
  });
});

describe("stacks", () => {
  it("shows the contents on a tap and on a hold", () => {
    vi.useFakeTimers();
    loadGame(SAMPLE_GAMES.stack);
    render(<App />);
    tap("0,-1");
    const list = () => screen.getByRole("region", { name: "Stack" });
    expect(
      within(list())
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["White beetle", "Black grasshopper"]);
    fireEvent.click(within(list()).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("region", { name: "Stack" })).toBeNull();
    pointer("pointerdown", pixel("0,-1"));
    act(() => void vi.advanceTimersByTime(HOLD_MS));
    expect(list()).toBeInTheDocument();
    pointer("pointerup", pixel("0,-1"));
    expect(list()).toBeInTheDocument();
    vi.useRealTimers();
  });
});

describe("view", () => {
  it("zooms with the buttons and centres again", () => {
    loadGame(OPENING);
    render(<App />);
    const initial = viewTransform();
    fireEvent.click(tool("Zoom out"));
    expect(viewTransform()).not.toBe(initial);
    fireEvent.click(tool("Center"));
    expect(viewTransform()).toBe(initial);
  });

  it("pans with a mouse but not with one finger", () => {
    loadGame(OPENING);
    render(<App />);
    const initial = viewTransform();
    const drag = (pointerType: string) => {
      pointer("pointerdown", { x: 400, y: 300 }, { pointerType });
      pointer("pointermove", { x: 460, y: 300 }, { pointerType });
      pointer("pointerup", { x: 460, y: 300 }, { pointerType });
    };
    drag("touch");
    expect(viewTransform()).toBe(initial);
    drag("mouse");
    expect(viewTransform()).not.toBe(initial);
    expect(screen.queryByTestId("selected-tile")).toBeNull();
  });

  it("zooms with two fingers and with the wheel", () => {
    loadGame(OPENING);
    render(<App />);
    const scale = () => Number(viewTransform().match(/scale\(([\d.]+)/)?.[1]);
    const initial = scale();
    pointer("pointerdown", { x: 300, y: 300 }, { pointerId: 1 });
    pointer("pointerdown", { x: 500, y: 300 }, { pointerId: 2 });
    pointer("pointermove", { x: 400, y: 300 }, { pointerId: 2 });
    pointer("pointerup", { x: 400, y: 300 }, { pointerId: 2 });
    pointer("pointercancel", { x: 300, y: 300 }, { pointerId: 1 });
    expect(scale()).toBeCloseTo(initial / 2);
    fireEvent.wheel(board(), { deltaY: -1 });
    expect(scale()).toBeGreaterThan(initial / 2);
  });
});

describe("tools in the panels", () => {
  it("opens the menu facing the player who tapped it", () => {
    render(<App />);
    fireEvent.click(within(panel("Black")).getByRole("button", { name: "Menu" }));
    expect(document.querySelector(".dlg")).toHaveClass("flip");
    fireEvent.click(button("Back to game"));
    fireEvent.click(tool("Menu"));
    expect(document.querySelector(".dlg")).not.toHaveClass("flip");
  });

  it("offers Undo to both players once there is a move", () => {
    render(<App />);
    expect(tool("Undo")).toBeDisabled();
    act(() => gameState().play(["p", "A", "0,0"]));
    fireEvent.click(within(panel("Black")).getByRole("button", { name: "Undo" }));
    expect(gameState().game.moves).toEqual([]);
  });

  it("refreshes the screen", () => {
    render(<App />);
    fireEvent.click(tool("Refresh"));
    expect(document.querySelector(".refresh.black")).toBeInTheDocument();
  });
});

describe("menus", () => {
  const openMenu = (item: string) => {
    fireEvent.click(tool("Menu"));
    fireEvent.click(button(item));
  };

  it("asks before it abandons a game", () => {
    loadGame(OPENING);
    render(<App />);
    openMenu("New game");
    fireEvent.click(button("Keep playing"));
    expect(gameState().game.moves).toHaveLength(4);
    openMenu("New game");
    fireEvent.click(button("Start new game"));
    expect(gameState().game.moves).toHaveLength(0);
    openMenu("History");
    expect(screen.getByText("No fully played games yet.")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Show all games"));
    expect(screen.getByText("Not finished")).toBeInTheDocument();
    fireEvent.click(button("Clear history"));
    fireEvent.click(button("Clear"));
    openMenu("History");
    expect(screen.getByText(/No games yet/)).toBeInTheDocument();
  });

  it("shows the result after a resignation", () => {
    loadGame(OPENING);
    render(<App />);
    openMenu("Black resigns");
    expect(screen.getByRole("dialog", { name: "White wins" })).toHaveTextContent("Black resigned.");
    fireEvent.click(button("Look at board"));
    expect(panel("White")).toHaveTextContent("You win! Black resigned.");
    expect(panel("Black")).toHaveTextContent("You resigned.");
  });

  it("shows a win and a draw", () => {
    loadGame(SAMPLE_GAMES.whiteWins);
    const { unmount } = render(<App />);
    expect(screen.getByRole("dialog")).toHaveTextContent("The queen of Black is surrounded.");
    expect(panel("Black")).toHaveTextContent("You lose. Your queen is surrounded.");
    unmount();
    loadGame(SAMPLE_GAMES.draw);
    render(<App />);
    expect(screen.getByRole("dialog", { name: "Draw" })).toBeInTheDocument();
    fireEvent.click(button("New game"));
    expect(gameState().game.moves).toEqual([]);
  });

  it("saves names, seating, theme and automatic refresh", () => {
    render(<App />);
    expect(panel("Black")).toHaveClass("flip");
    openMenu("Settings");
    fireEvent.change(screen.getByLabelText("White player name"), { target: { value: "Ann" } });
    fireEvent.change(screen.getByLabelText("Black player name"), { target: { value: " " } });
    fireEvent.click(screen.getByLabelText("Side by side"));
    fireEvent.click(screen.getByLabelText("Dark"));
    fireEvent.click(screen.getByLabelText("Every 10 turns"));
    fireEvent.click(button("Save"));
    expect(useSettingsStore.getState()).toMatchObject({
      names: ["Ann", "Black"],
      flip: false,
      theme: "dark",
      autoRefresh: 10,
    });
    expect(panel("White")).toHaveTextContent("Ann");
    expect(panel("Black")).not.toHaveClass("flip");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("turns a dialog to the other player and closes on Escape", () => {
    render(<App />);
    openMenu("Rules");
    fireEvent.click(button("Turn to the other player"));
    expect(document.querySelector(".dlg")).toHaveClass("flip");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("expansion tiles", () => {
  const ALL = { M: true, L: true, P: true };
  /** White: pillbug, queen, mosquito, beetle; the mosquito touches all the others. */
  const PILLBUG_GAME: readonly Move[] = [
    ["p", "P", "0,0"],
    ["p", "Q", "1,0"],
    ["p", "Q", "-1,0"],
    ["p", "M", "2,0"],
    ["p", "M", "-1,1"],
    ["p", "L", "3,0"],
    ["p", "B", "-2,1"],
    ["p", "A", "3,-1"],
  ];
  const takeable = () =>
    [...document.querySelectorAll("[data-takeable]")].map((element) =>
      element.getAttribute("data-takeable"),
    );

  it("are off at first and apply from the next game", () => {
    loadGame(OPENING);
    render(<App />);
    expect(within(panel("White")).queryByRole("button", { name: /Pillbug/ })).toBeNull();
    fireEvent.click(tool("Menu"));
    fireEvent.click(button("Settings"));
    expect(screen.getByLabelText("Ladybug")).not.toBeChecked();
    fireEvent.click(screen.getByLabelText("Pillbug"));
    fireEvent.click(button("Save"));
    expect(gameState().game).toMatchObject({ moves: OPENING, expansions: { P: false } });
    act(() => gameState().startNew());
    expect(tray("White", /Pillbug, 1 left/)).toBeEnabled();
    expect(within(panel("White")).queryByRole("button", { name: /Ladybug/ })).toBeNull();
  });

  it("apply at once while no tile is placed", () => {
    render(<App />);
    fireEvent.click(tool("Menu"));
    fireEvent.click(button("Settings"));
    fireEvent.click(screen.getByLabelText("Mosquito"));
    fireEvent.click(button("Save"));
    expect(tray("White", /Mosquito, 1 left/)).toBeEnabled();
  });

  it("the pillbug takes a marked tile and puts it down", () => {
    loadGame(PILLBUG_GAME, { expansions: ALL });
    render(<App />);
    tap("0,0");
    expect(takeable().sort()).toEqual(["-1,0", "-1,1"]);
    expect(targets()).toEqual([]);
    expect(panel("White")).toHaveTextContent("Tap arrows to take a tile");
    tap("1,0");
    expect(panel("White")).toHaveTextContent("Taking this tile would split the hive");
    expect(takeable()).toHaveLength(2);
    tap("-1,0");
    expect(panel("White")).toHaveTextContent("Tap a dashed space to put it down");
    expect(takeable()).toEqual([]);
    tap("0,0");
    expect(takeable()).toHaveLength(2);
    tap("-1,0");
    tap("0,-1");
    expect(gameState().game.moves.at(-1)).toEqual(["m", "-1,0", "0,-1"]);
  });

  it("one tap on a tile with both marks takes it, a second one climbs onto it", () => {
    loadGame(PILLBUG_GAME, { expansions: ALL });
    render(<App />);
    tap("-1,1");
    expect(takeable()).toContain("-2,1");
    expect(targets()).toContain("-2,1");
    tap("-2,1");
    expect(gameState().game.moves).toHaveLength(8);
    expect(panel("White")).toHaveTextContent("or the tile again to climb");
    tap("-2,1");
    expect(gameState().game.moves.at(-1)).toEqual(["m", "-1,1", "-2,1"]);
  });
});

describe("board background", () => {
  it("is a honeycomb at first, stays still during a move and can be turned off", () => {
    loadGame(OPENING);
    render(<App />);
    const changes = watch(screen.getByTestId("backdrop"));
    tap("-1,0");
    tap("-1,1");
    expect(gameState().game.moves).toHaveLength(5);
    expect(changes()).toEqual([]);
    fireEvent.click(tool("Menu"));
    fireEvent.click(button("Settings"));
    fireEvent.click(screen.getByLabelText("Plain"));
    fireEvent.click(button("Save"));
    expect(screen.queryByTestId("backdrop")).toBeNull();
  });
});

describe("minimal repaint for e-ink", () => {
  it("selecting a tile leaves the other player's panel and the view alone", () => {
    loadGame(OPENING);
    render(<App />);
    const blackChanges = watch(panel("Black"));
    const before = viewTransform();
    tap("-1,0");
    expect(blackChanges()).toEqual([]);
    expect(viewTransform()).toBe(before);
  });

  it("a move repaints only the tiles it concerns", () => {
    loadGame(OPENING);
    render(<App />);
    tap("-1,0");
    const untouched = ["0,0", "1,0"].map((space) =>
      watch(document.querySelector(`[data-space="${space}"]`) as Element),
    );
    tap("-1,1");
    expect(gameState().game.moves).toHaveLength(5);
    for (const changes of untouched) expect(changes()).toEqual([]);
  });

  it("the menu leaves the board and both panels alone", () => {
    render(<App />);
    const regions = [board(), panel("White"), panel("Black")].map(watch);
    fireEvent.click(tool("Menu"));
    for (const changes of regions) expect(changes()).toEqual([]);
  });
});
