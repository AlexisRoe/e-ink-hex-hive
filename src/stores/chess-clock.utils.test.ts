import { formatTimeLeft, msToNextStep } from "./chess-clock.utils";

it.each([
  [600_000, "10 min"],
  [540_001, "10 min"],
  [540_000, "9 min"],
  [60_001, "2 min"],
  [60_000, "1 min"],
  [50_001, "1 min"],
  [50_000, "50 s"],
  [9_999, "10 s"],
  [0, "0 s"],
])("shows %i ms as %s", (left, text) => {
  expect(formatTimeLeft(left)).toBe(text);
});

it("waits until the next step of ten seconds", () => {
  expect(msToNextStep(600_000)).toBe(10_000);
  expect(msToNextStep(599_000)).toBe(9_000);
  expect(msToNextStep(3)).toBe(3);
});
