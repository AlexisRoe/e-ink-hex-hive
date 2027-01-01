import type { Move } from "./hive.types";
import { isLegal, replayMoves } from "./moves.utils";
import { applyMove, initialPosition } from "./position.utils";

const BEETLE_GAME: readonly Move[] = [
  ["p", "B", "0,0"],
  ["p", "Q", "1,0"],
  ["p", "Q", "-1,0"],
  ["p", "G", "2,0"],
];

describe("replayMoves", () => {
  it("keeps the moves before the first illegal one", () => {
    const replay = replayMoves([...BEETLE_GAME, ["p", "A", "9,9"], ["m", "-1,0", "-1,1"]]);

    expect(replay.moves).toEqual(BEETLE_GAME);
    expect(replay.position.turnsTaken).toBe(BEETLE_GAME.length);
  });

  it("refuses a pass while a move is possible", () => {
    expect(replayMoves([["x"]]).moves).toEqual([]);
  });
});

it("a beetle climbs onto a tile and uncovers it again", () => {
  const climbed = applyMove(replayMoves(BEETLE_GAME).position, ["m", "0,0", "1,0"]);

  // The beetle is not free to leave here: White's queen would be cut off.
  expect(isLegal(replayMoves(BEETLE_GAME).position, ["m", "0,0", "1,0"])).toBe(false);
  expect(climbed.board["1,0"]).toEqual([
    [1, "Q"],
    [0, "B"],
  ]);
  expect(climbed.last).toEqual({ from: "0,0", to: "1,0" });
  expect(applyMove({ ...climbed, turn: 0 }, ["m", "1,0", "0,0"]).board["1,0"]).toEqual([[1, "Q"]]);
});

it("moving from an empty space is an error", () => {
  expect(() => applyMove(initialPosition(), ["m", "0,0", "1,0"])).toThrow("No tile to move");
});
