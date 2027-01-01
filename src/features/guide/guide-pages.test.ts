import { neighbors } from "@/engine/hex.utils";
import { BLACK, TILE_TYPES, WHITE } from "@/engine/hive.constants";
import type { Position, Space } from "@/engine/hive.types";
import {
  blockReason,
  isLegal,
  moveTargets,
  mustPass,
  placementTargets,
  takeableTiles,
} from "@/engine/moves.utils";
import {
  heightAt,
  isConnected,
  mustPlaceQueen,
  outcomeOf,
  ownTurnNumber,
  queenNeighbors,
  topTile,
} from "@/engine/position.utils";
import { selectedSpace, selectionTargets } from "@/features/board/board-tap.utils";
import { EXERCISES } from "./exercises.constants";
import type { Picture } from "./guide.types";
import { GUIDE_PAGES } from "./guide-pages.constants";
import { arrowAlong, pictureViewBox } from "./guide-picture.utils";
import { sketchPosition } from "./sketch.utils";

/** Spaces around a queen once she is surrounded. */
const ALL_SIDES = 6;

/** Highest turn on which a queen may still be in the tray. */
const QUEEN_DEADLINE = 4;

const sorted = (spaces: readonly Space[]) => [...spaces].sort();

/** Picture `index` of a page with its position and the spaces it shows as legal. */
function shown(id: string, index = 0) {
  const picture = GUIDE_PAGES.find((page) => page.id === id)?.pictures[index] as Picture;
  const position = sketchPosition(picture.board, picture.last);

  return { picture, position, targets: selectionTargets(position, picture.selection ?? null) };
}

const POSITIONS: [string, Position][] = [
  ...GUIDE_PAGES.flatMap(({ id, pictures }) =>
    pictures.map(({ board, last }, index): [string, Position] => [
      `page ${id} ${index + 1}`,
      sketchPosition(board, last),
    ]),
  ),
  ...EXERCISES.map(({ id, board }): [string, Position] => [
    `exercise ${id}`,
    sketchPosition(board),
  ]),
];

describe("example positions", () => {
  it.each(POSITIONS)("%s could occur in a game", (_, position) => {
    const { board, reserves } = position;
    const tiles = Object.values(board).flat();
    const count = (player: number) => tiles.filter(([owner]) => owner === player).length;

    expect(isConnected(board)).toBe(true);
    // Nobody has more tiles of a type than the game contains.
    expect(reserves.flatMap((reserve) => TILE_TYPES.map((type) => reserve[type]))).not.toContain(
      -1,
    );
    // A player can only fall behind by moving instead of placing, so both queens are down then.
    const hasBothQueens = [WHITE, BLACK].every(
      (player) => queenNeighbors(position, player) !== null,
    );
    expect(hasBothQueens || count(WHITE) === count(BLACK)).toBe(true);
    expect(hasBothQueens || ownTurnNumber(position) <= QUEEN_DEADLINE).toBe(true);
    expect(
      Object.values(board).every((stack) => stack.slice(1).every(([, type]) => type === "B")),
    ).toBe(true);
  });

  it("only the page about the goal shows a finished game", () => {
    const finished = POSITIONS.filter(([, position]) => outcomeOf(position) !== null);

    expect(finished.map(([name]) => name)).toEqual(["page goal 1"]);
  });
});

describe("marks in the pictures", () => {
  const PICTURES = GUIDE_PAGES.flatMap(({ id, pictures }) =>
    pictures.map((_, index): [string, number] => [id, index]),
  );

  it.each(PICTURES)("%s %i shows what the rules allow", (id, index) => {
    const { picture, position, targets } = shown(id, index);

    if (picture.selection) expect(targets).not.toEqual([]);

    for (const space of picture.crossed ?? []) {
      expect(targets).not.toContain(space);

      if (position.board[space]) expect(blockReason(position, space)).toBe("pinned");
    }

    const path = picture.path ?? [];

    if (path.length) {
      expect(path[0]).toBe(selectedSpace(picture.selection ?? null));
      expect(targets).toContain(path.at(-1));
      path.slice(1).forEach((space, step) => {
        expect(neighbors(path[step] as Space)).toContain(space);
      });
    }
  });
});

describe("claims in the text", () => {
  it("goal: the black queen is surrounded by both colors", () => {
    const { position } = shown("goal");
    const around = neighbors("0,0").map((space) => topTile(position.board, space)?.[0]);

    expect(outcomeOf(position)).toBe(WHITE);
    expect(queenNeighbors(position, BLACK)).toBe(ALL_SIDES);
    expect(around).toEqual(expect.arrayContaining([WHITE, BLACK]));
  });

  it("placing: crossed spaces touch both colors, dashed ones only White", () => {
    const { picture, position, targets } = shown("placing");
    const colorsAround = (space: Space) =>
      new Set(neighbors(space).flatMap((next) => topTile(position.board, next)?.[0] ?? []));

    for (const space of targets) expect(colorsAround(space)).toEqual(new Set([WHITE]));

    for (const space of picture.crossed ?? []) {
      expect(colorsAround(space)).toEqual(new Set([WHITE, BLACK]));
    }
  });

  it("deadline: on the fourth turn only the queen can be placed and nothing can move", () => {
    const { position } = shown("deadline");

    expect(ownTurnNumber(position)).toBe(QUEEN_DEADLINE);
    expect(mustPlaceQueen(position)).toBe(true);
    expect(TILE_TYPES.filter((type) => placementTargets(position, type).length > 0)).toEqual(["Q"]);
    expect(blockReason(position, "-1,0")).toBe("queen");
  });

  it("queen and pillbug: one space", () => {
    for (const id of ["queen", "pillbug"]) {
      for (const space of shown(id).targets) expect(neighbors("0,0")).toContain(space);
    }

    expect(takeableTiles(shown("pillbug").position, "0,0")).not.toEqual([]);
  });

  it("beetle: empty spaces and tiles next to it", () => {
    const { position, targets } = shown("beetle");
    const heights = targets.map((space) => heightAt(position.board, space));

    for (const space of targets) expect(neighbors("0,0")).toContain(space);

    expect(heights).toEqual(expect.arrayContaining([0, 1]));
  });

  it("spider: an arrow of three steps over empty spaces", () => {
    const { picture, position } = shown("spider");
    const steps = picture.path?.slice(1) ?? [];

    expect(steps).toHaveLength(3);
    expect(steps.every((space) => heightAt(position.board, space) === 0)).toBe(true);
  });

  it("grasshopper: an arrow over tiles to the first empty space", () => {
    const { picture, position } = shown("grasshopper");
    const heights = picture.path?.map((space) => heightAt(position.board, space));

    expect(heights).toEqual([1, 1, 1, 0]);
  });

  it("ant: every empty space around the hive", () => {
    const { position, targets } = shown("ant");
    const others = Object.keys(position.board).filter((space) => space !== "0,0");
    const edge = new Set(others.flatMap(neighbors).filter((space) => !position.board[space]));

    expect(sorted(targets)).toEqual(sorted([...edge]));
  });

  it("one hive: exactly the crossed white tiles are pinned", () => {
    const { picture, position } = shown("hive");
    const white = Object.keys(position.board).filter(
      (space) => topTile(position.board, space)?.[0] === WHITE,
    );

    for (const space of white) {
      expect(moveTargets(position, space).length > 0).toBe(!picture.crossed?.includes(space));
    }
  });

  it("gap: the crossed space is empty, and a grasshopper in the same place gets in", () => {
    const { picture, position } = shown("gap");
    const jumper = sketchPosition({ ...picture.board, "2,0": "wG" });

    expect(heightAt(position.board, "0,0")).toBe(0);
    expect(moveTargets(jumper, "2,0")).toContain("0,0");
  });

  it("stacks: the badge shows two tiles", () => {
    expect(heightAt(shown("stacks").position.board, "0,0")).toBe(2);
  });

  it("passing: White can neither place nor move", () => {
    const { position } = shown("passing");

    expect(mustPass(position)).toBe(true);
    expect(topTile(position.board, "-1,0")).toEqual([BLACK, "B"]);
  });

  it("board: the last tile could have come from the dot", () => {
    const { position } = shown("board");
    const { from, to } = position.last as { from: Space; to: Space };
    const { [to]: moved, ...rest } = position.board;
    const before = {
      ...position,
      board: { ...rest, [from]: moved ?? [] },
      turn: BLACK,
      last: null,
    };

    expect(isLegal(before, ["m", from, to])).toBe(true);
  });

  it("mosquito: jumps like the grasshopper and slides like the queen", () => {
    const { picture, targets } = shown("mosquito");
    const as = (type: string) =>
      moveTargets(sketchPosition({ ...picture.board, "0,0": type }), "0,0");
    // Another insect in its place shows what it copies; the game has one queen per player.
    const queen = moveTargets(
      sketchPosition({ ...picture.board, "0,0": "wQ", "1,-1": "wA" }),
      "0,0",
    );

    expect(sorted(targets)).toEqual(sorted([...new Set([...as("wG"), ...queen])]));
  });

  it("ladybug: two steps on tiles, then one down", () => {
    const { picture, position } = shown("ladybug");
    const heights = picture.path?.map((space) => heightAt(position.board, space));

    expect(heights).toEqual([1, 1, 1, 0]);
  });

  it("ability: the tile taken in the second picture has a double arrow in the first", () => {
    const first = shown("ability");
    const second = shown("ability", 1);

    expect(second.picture.board).toEqual(first.picture.board);
    expect(takeableTiles(first.position, "0,0")).toEqual(
      expect.arrayContaining(["1,-1", selectedSpace(second.picture.selection ?? null)]),
    );

    for (const space of second.targets) expect(neighbors("0,0")).toContain(space);
  });

  it("every insect has a page, the optional ones marked as such", () => {
    const optional = GUIDE_PAGES.filter((page) => page.isOptional).map(({ id }) => id);

    expect(optional).toEqual(["mosquito", "ladybug", "pillbug", "ability"]);
    expect(GUIDE_PAGES.map(({ id }) => id)).toEqual(
      expect.arrayContaining(["queen", "beetle", "spider", "grasshopper", "ant"]),
    );
  });
});

describe("drawing", () => {
  it("fits large hives and keeps small ones at the usual scale", () => {
    const [, , small] = pictureViewBox(["0,0"], false).split(" ").map(Number);
    const [, , large] = pictureViewBox(["0,0", "9,0"], false).split(" ").map(Number);

    expect(large).toBeGreaterThan(small as number);
  });

  it("needs two spaces for an arrow", () => {
    expect(arrowAlong(["0,0"])).toBeNull();
    expect(arrowAlong(["0,0", "1,0"])?.angle).toBe(0);
  });
});
