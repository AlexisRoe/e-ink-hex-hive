import { areaPoint, areaSize, isAppSideways } from "./board-area.utils";

const RECT = { left: 100, top: 50, right: 400, width: 300, height: 800 };

describe("board area", () => {
  afterEach(() => document.body.removeAttribute("style"));

  it("knows from the styles whether the app is drawn sideways", () => {
    expect(isAppSideways()).toBe(false);
    document.body.style.setProperty("--app-sideways", "1");
    expect(isAppSideways()).toBe(true);
  });

  it("is as wide as the screen is high when drawn sideways", () => {
    expect(areaSize(RECT, false)).toEqual({ width: 300, height: 800 });
    expect(areaSize(RECT, true)).toEqual({ width: 800, height: 300 });
  });

  it.each([
    ["upright", false, false, { x: 10, y: 20 }],
    ["upside down", false, true, { x: 290, y: 780 }],
    ["sideways", true, false, { x: 20, y: 290 }],
    ["sideways and upside down", true, true, { x: 780, y: 10 }],
  ])("measures a point %s", (_, isSideways, isTurned, expected) => {
    expect(areaPoint({ clientX: 110, clientY: 70 }, RECT, isSideways, isTurned)).toEqual(expected);
  });
});
