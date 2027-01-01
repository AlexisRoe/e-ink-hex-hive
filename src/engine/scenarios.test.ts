import { BLACK, TILE_TYPES, WHITE } from "./hive.constants";
import type { Player, Position, Reserve, Tile, TileType } from "./hive.types";
import { blockReason, isLegal, moveTargets, placementTargets } from "./moves.utils";
import { outcomeOf } from "./position.utils";
import scenarios from "./scenarios.json";

/** One rule scenario of the prototype, as plain data. */
interface Scenario {
  id: string;
  area: string;
  name: string;
  board: Record<string, string>;
  turn: string;
  ply: number;
  reserve: { w: string; b: string };
  check: string;
  at?: string;
  expect: unknown;
}

const playerOf = (letter: string | undefined): Player => (letter === "w" ? WHITE : BLACK);

const reserveOf = (letters: string) =>
  Object.fromEntries(
    TILE_TYPES.map((type) => [type, [...letters].filter((letter) => letter === type).length]),
  ) as Record<TileType, number> as Reserve;

const load = (scenario: Scenario): Position => ({
  board: Object.fromEntries(
    Object.entries(scenario.board).map(([space, stack]) => [
      space,
      stack.split(" ").map((code): Tile => [playerOf(code[0]), code[1] as TileType]),
    ]),
  ),
  reserves: [reserveOf(scenario.reserve.w), reserveOf(scenario.reserve.b)],
  turn: playerOf(scenario.turn),
  turnsTaken: scenario.ply,
  last: null,
});

const sorted = (spaces: readonly string[]) => [...spaces].sort();
const RESULT_CODES = new Map<unknown, string>([
  [WHITE, "w"],
  [BLACK, "b"],
  ["draw", "draw"],
]);

describe("rule scenarios", () => {
  for (const scenario of scenarios as Scenario[]) {
    it(`${scenario.id} ${scenario.area}: ${scenario.name}`, () => {
      const position = load(scenario);
      const at = scenario.at ?? "";
      const expected = scenario.expect as string[];

      switch (scenario.check) {
        case "drops":
          expect(sorted(placementTargets(position, at as TileType))).toEqual(sorted(expected));
          break;
        case "moves":
          expect(sorted(moveTargets(position, at))).toEqual(sorted(expected));
          break;
        case "includes":
          expect(moveTargets(position, at)).toEqual(expect.arrayContaining(expected));
          break;
        case "excludes": {
          const targets = moveTargets(position, at);
          expect(targets.length).toBeGreaterThan(0);
          for (const space of expected) expect(targets).not.toContain(space);
          break;
        }
        case "why":
          expect(blockReason(position, at) ?? "").toBe(scenario.expect);
          break;
        case "result":
          expect(RESULT_CODES.get(outcomeOf(position)) ?? null).toBe(scenario.expect);
          break;
        case "pass":
          expect(isLegal(position, ["x"])).toBe(scenario.expect);
          break;
        default:
          expect.unreachable(`unknown check ${scenario.check}`);
      }
    });
  }
});
