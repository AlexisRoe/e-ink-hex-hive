import {
  dragView,
  fitView,
  MAX_SCALE,
  MIN_SCALE,
  showsHive,
  spaceAt,
  spaceCenter,
  toBoard,
  zoomAt,
} from "./board-view.utils";

const SIZE = { width: 700, height: 600 };
const LINE = ["0,0", "1,0", "2,0", "3,0", "4,0", "5,0", "6,0"];

describe("spaces and points", () => {
  it("finds the space at its centre and near its edge", () => {
    for (let q = -6; q <= 6; q++) {
      for (let r = -6; r <= 6; r++) {
        const { x, y } = spaceCenter(`${q},${r}`);

        for (const [dx, dy] of [
          [0, 0],
          [80, 0],
          [-80, 0],
          [0, 90],
          [0, -90],
        ] as const) {
          expect(spaceAt({ x: x + dx, y: y + dy })).toBe(`${q},${r}`);
        }
      }
    }
  });

  it("never returns a negative zero", () => {
    expect(spaceAt({ x: -5, y: -5 })).toBe("0,0");
  });
});

describe("fitView", () => {
  it("centres a small hive at the largest zoom", () => {
    const view = fitView(["0,0"], SIZE);

    expect(view.scale).toBe(MAX_SCALE);
    expect(toBoard(view, { x: 350, y: 300 })).toEqual({ x: 0, y: 0 });
  });

  it("shrinks until a large hive fits with the spaces around it", () => {
    const small = fitView(["0,0"], SIZE);
    const fitted = fitView(LINE, SIZE);

    expect(showsHive(small, LINE, SIZE)).toBe(false);
    expect(fitted.scale).toBeLessThan(MAX_SCALE);
    expect(showsHive({ ...fitted, scale: fitted.scale * 0.999 }, LINE, SIZE)).toBe(true);
  });
});

describe("zooming and panning", () => {
  const view = { scale: 0.4, x: 100, y: 50 };

  it("keeps the point under the pointer and the limits", () => {
    const anchor = { x: 200, y: 120 };
    const before = toBoard(view, anchor);
    const after = toBoard(zoomAt(view, 1.3, anchor), anchor);

    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
    expect(zoomAt(view, 100, anchor).scale).toBe(MAX_SCALE);
    expect(zoomAt(view, 0.001, anchor).scale).toBe(MIN_SCALE);
  });

  it("pans with one pointer", () => {
    expect(dragView(view, [{ x: 10, y: 10 }], [{ x: 30, y: 5 }])).toEqual({
      scale: 0.4,
      x: 120,
      y: 45,
    });
  });

  it("zooms with two pointers", () => {
    const start = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ];
    const end = [
      { x: 75, y: 100 },
      { x: 225, y: 100 },
    ];

    expect(dragView(view, start, end).scale).toBeCloseTo(0.6);
  });
});
