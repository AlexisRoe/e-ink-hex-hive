import { fireEvent, render, screen, within } from "@testing-library/react";
import { App } from "@/app/app.component";
import { CLOCK_STEP_MS, MINUTE_MS } from "@/config/app.config";
import { type Point, spaceCenter } from "@/features/board/board-view.utils";
import { useHistoryStore } from "@/stores/history.store";
import { gameState, loadGame, OPENING } from "@/test/game.utils";
import { passTime } from "@/test/time.utils";
import { EXERCISES } from "./exercises.constants";
import { GUIDE_PAGES } from "./guide-pages.constants";

/** Size of the board area; jsdom has no layout. */
const AREA = { left: 100, top: 50, width: 800, height: 600 };

const dialog = () => screen.getByRole("dialog");
const click = (name: string | RegExp) =>
  fireEvent.click(within(dialog()).getByRole("button", { name }));
const board = () => within(dialog()).getByRole("img", { name: "Hive board" });

/** Opens the guide from the menu of White. */
function openGuide() {
  render(<App />);
  const panel = screen.getByRole("region", { name: "White" });
  fireEvent.click(within(panel).getByRole("button", { name: "Menu" }));
  click("How to play");
}

/** Opens the exercise of the page with this title. */
function tryPage(title: string) {
  openGuide();
  click("Contents");
  click(title);
  click("Try it");
}

/** Position of a space on the screen, also on a board that is upside down. */
function pixel(space: string): Point {
  const transform = within(board()).getByTestId("view").getAttribute("transform") ?? "";
  const [x = 0, y = 0, scale = 1] = (transform.match(/-?[\d.]+/g) ?? []).map(Number);
  const center = spaceCenter(space);
  const at = { x: center.x * scale + x, y: center.y * scale + y };
  const isTurned = document.querySelector(".eink-modal--flipped") !== null;

  return {
    x: AREA.left + (isTurned ? AREA.width - at.x : at.x),
    y: AREA.top + (isTurned ? AREA.height - at.y : at.y),
  };
}

function tap(space: string) {
  const { x: clientX, y: clientY } = pixel(space);

  for (const type of ["pointerdown", "pointerup"]) {
    const init = { bubbles: true, pointerId: 1, pointerType: "touch", clientX, clientY };
    fireEvent(board(), new PointerEvent(type, init));
  }
}

beforeEach(() => {
  vi.spyOn(Element.prototype, "setPointerCapture").mockReturnValue(undefined);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(AREA.left, AREA.top, AREA.width, AREA.height),
  );
});

afterEach(() => vi.restoreAllMocks());

describe("guide", () => {
  it("is not opened on the first start", () => {
    render(<App />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("turns through all pages and back", () => {
    openGuide();

    for (const [index, { title, pictures }] of GUIDE_PAGES.entries()) {
      expect(screen.getByRole("dialog", { name: title })).toHaveTextContent(
        `page ${index + 1} of ${GUIDE_PAGES.length}`,
      );

      for (const { alt } of pictures) expect(screen.getByRole("img", { name: alt })).toBeVisible();

      if (index < GUIDE_PAGES.length - 1) click("Next");
    }

    expect(within(dialog()).getByRole("button", { name: "Next" })).toBeDisabled();
    click("Back");
    expect(screen.getByRole("dialog", { name: "Pillbug" })).toHaveTextContent("optional insect");
  });

  it("lists the optional insects separately", () => {
    openGuide();
    click("Contents");
    expect(screen.getByRole("heading", { name: "Optional insects" })).toBeInTheDocument();
    click("Ladybug");
    expect(screen.getByRole("dialog", { name: "Ladybug" })).toBeInTheDocument();
  });

  it("closes", () => {
    openGuide();
    click("Close");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("tutorial", () => {
  it("returns from an exercise to the page it was opened from", () => {
    tryPage("Spider");
    expect(dialog()).toHaveTextContent("Tutorial, exercise 4");
    click("Back to guide");
    expect(screen.getByRole("dialog", { name: "Spider" })).toHaveTextContent("page 6 of");
  });

  it("explains a wrong tap, confirms the right one and goes on", () => {
    tryPage("Beetle");
    tap("0,0");
    expect(dialog()).toHaveTextContent("Tap a dashed space to move there.");
    tap("1,-1");
    expect(dialog()).toHaveTextContent("That is legal, but the beetle should climb");
    tap("1,0");
    expect(dialog()).toHaveTextContent("Well done.");
    click("Next");
    expect(dialog()).toHaveTextContent("Move your spider");
    expect(dialog()).toHaveTextContent("You play White.");
  });

  it("places a tile from its own tray", () => {
    openGuide();
    click("Start the tutorial");
    click(/Soldier ant, 3 left/);
    tap("-2,0");
    expect(dialog()).toHaveTextContent("Well done.");
  });

  it("finds the tapped space on a board turned to the other player", () => {
    tryPage("Pillbug ability");
    click("Turn to the other player");
    tap("0,0");
    tap("1,0");
    tap("-1,1");
    expect(dialog()).toHaveTextContent("Well done.");
  });

  it("can be skipped to the last exercise, which leads back to the guide", () => {
    openGuide();
    click("Start the tutorial");

    for (const { title } of EXERCISES.slice(0, -1)) {
      expect(screen.getByRole("dialog", { name: title })).toBeInTheDocument();
      click("Skip");
    }

    expect(within(dialog()).queryByRole("button", { name: "Skip" })).toBeNull();
    click("Back to guide");
    expect(screen.getByRole("dialog", { name: "The goal" })).toBeInTheDocument();
  });

  it("changes only what a tap is about", () => {
    tryPage("Beetle");
    const observer = new MutationObserver(() => {});
    observer.observe(document.body, { subtree: true, childList: true, attributes: true });
    tap("0,0");
    const changed = observer.takeRecords().map(({ target }) => target as Element);
    const feedback = dialog().querySelector(".tutorial-feedback");
    const view = within(board()).getByTestId("view");

    expect(changed).not.toEqual([]);
    expect(changed.every((node) => view.contains(node) || node === feedback)).toBe(true);
    expect(changed).not.toContain(board());
    observer.disconnect();
  });
});

describe("the running game", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("keeps its moves, its history and its time", () => {
    loadGame(OPENING, { clock: { limit: 10 * MINUTE_MS, used: [0, 0] } });
    const { entries } = useHistoryStore.getState();
    tryPage("Beetle");
    const { game } = gameState();
    passTime(5 * CLOCK_STEP_MS);
    tap("0,0");
    tap("1,0");
    passTime(5 * CLOCK_STEP_MS);
    expect(dialog()).toHaveTextContent("Well done.");
    expect(gameState().game).toBe(game);
    expect(gameState().clockSince).toBeNull();
    expect(useHistoryStore.getState().entries).toBe(entries);
    click("Close");
    passTime(CLOCK_STEP_MS);
    expect(gameState().game.clock?.used[0]).toBe(CLOCK_STEP_MS);
  });
});
