import { NO_EXPANSIONS, STARTING_RESERVE } from "@/engine/hive.constants";
import type { Board, Position } from "@/engine/hive.types";
import { initialPosition } from "@/engine/position.utils";
import { decideTap, type Selection } from "./board-tap.utils";

const NO_TILES = { ...STARTING_RESERVE, Q: 0, B: 0, S: 0, G: 0, A: 0 };
const LINE: Board = { "-1,0": [[0, "Q"]], "0,0": [[0, "P"]], "1,0": [[1, "Q"]] };
const PILLBUG: Selection = { kind: "board", from: "0,0" };

/** White to move, both reserves empty. */
const positionOf = (board: Board, last: string | null = null): Position => ({
  ...initialPosition(NO_EXPANSIONS),
  board,
  reserves: [NO_TILES, NO_TILES],
  turnsTaken: 20,
  last: last === null ? null : { from: null, to: last },
});

describe("decideTap with a pillbug", () => {
  it("does not select an enemy tile on its own", () => {
    expect(decideTap(positionOf(LINE), null, "1,0").selection).toBeNull();
  });

  it("selects a pinned pillbug for its ability and takes an enemy tile", () => {
    expect(decideTap(positionOf(LINE), null, "0,0").selection).toEqual(PILLBUG);
    expect(decideTap(positionOf(LINE), PILLBUG, "1,0").selection).toEqual({
      kind: "taken",
      by: "0,0",
      from: "1,0",
    });
  });

  it("explains that the last tile played cannot be taken and keeps the pillbug", () => {
    expect(decideTap(positionOf(LINE, "1,0"), PILLBUG, "1,0")).toMatchObject({
      selection: PILLBUG,
      notice: "Just played: it cannot be taken now",
    });
  });

  it("shows the contents of a stack that cannot be taken", () => {
    const board: Board = {
      ...LINE,
      "1,0": [
        [1, "Q"],
        [1, "B"],
      ],
    };

    expect(decideTap(positionOf(board), PILLBUG, "1,0")).toMatchObject({
      notice: "A tile in a stack cannot be taken",
      peek: "1,0",
    });
  });

  it("explains that a tile moved by a pillbug rests", () => {
    expect(decideTap(positionOf(LINE, "-1,0"), null, "-1,0").notice).toBe(
      "Just moved by a pillbug: it rests now",
    );
  });
});
