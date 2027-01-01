import { isMove, isMoveList, isOutcome, isSpace } from "./guards.utils";

describe("isSpace", () => {
  it.each(["0,0", "-1,12", "3,-4"])("accepts %s", (space) => expect(isSpace(space)).toBe(true));

  it.each(["-0,0", "01,2", "1", "1,2,3", " 1,2", "1.5,0", "999,0", "__proto__", 5, null])(
    "rejects %s",
    (space) => expect(isSpace(space)).toBe(false),
  );
});

describe("isMove", () => {
  it("accepts placements, moves and passes", () => {
    expect(isMoveList([["p", "Q", "0,0"], ["m", "0,0", "1,0"], ["x"]])).toBe(true);
  });

  it.each([
    [["p", "Z", "0,0"]],
    [["p", "constructor", "0,0"]],
    [["m", "Q", "0,0"]],
    [["m", "0,0"]],
    [["x", "0,0"]],
    [["p", "Q", "0,0", 1]],
    ["pQ0,0"],
    [null],
  ])("rejects %j", (move) => expect(isMove(move)).toBe(false));
});

it("isOutcome knows winners and draws", () => {
  expect([0, 1, "draw", 2, null].map(isOutcome)).toEqual([true, true, true, false, false]);
});
