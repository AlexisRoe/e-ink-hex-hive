import { neighbors } from "@/engine/hex.utils";
import { BLACK, WHITE } from "@/engine/hive.constants";
import type { Move, Position, Space } from "@/engine/hive.types";
import { allMoves, isLegal } from "@/engine/moves.utils";
import { outcomeOf, queenNeighbors, topTile } from "@/engine/position.utils";
import { meetsGoal, pickTile, startAttempt, tapSpace } from "./exercise.utils";
import { EXERCISES } from "./exercises.constants";
import type { Exercise, ExerciseId } from "./guide.types";

const exerciseOf = (id: ExerciseId) => EXERCISES.find((exercise) => exercise.id === id) as Exercise;

/** Plays `move` with the taps a player needs. */
function playByTapping(exercise: Exercise, move: Move) {
  const start = startAttempt(exercise);

  if (move[0] === "x") return start;

  if (move[0] === "p") return tapSpace(exercise, pickTile(start, move[1]), move[2]);

  const { tile, takes } = exercise.goal;
  const taps = [tile, ...(takes ? [takes] : []), move[2]];

  return taps.reduce((attempt, space) => tapSpace(exercise, attempt, space), start);
}

const solutionsOf = ({ goal }: Exercise, position: Position) =>
  allMoves(position).filter((move) => meetsGoal(goal, move));

describe.each(EXERCISES.map((exercise) => [exercise.id, exercise] as const))(
  "exercise %s",
  (_, exercise) => {
    const { position } = startAttempt(exercise);
    const solutions = solutionsOf(exercise, position);

    it("is solved by tapping every legal move that meets the goal", () => {
      expect(solutions).not.toEqual([]);

      for (const move of solutions) {
        expect(isLegal(position, move)).toBe(true);
        expect(playByTapping(exercise, move)).toMatchObject({
          isSolved: true,
          selection: null,
          feedback: exercise.done,
        });
      }
    });

    it("lists only spaces that can be reached", () => {
      const reached = solutions.map((move) => move.at(-1));

      for (const space of exercise.goal.spaces ?? []) expect(reached).toContain(space);
    });

    it("explains every legal move of the right tile that misses the goal", () => {
      const { tile, takes } = exercise.goal;
      const misses = allMoves(position).filter(
        (move) =>
          !meetsGoal(exercise.goal, move) &&
          (tile === "tray" ? move[0] === "p" : move[0] === "m" && move[1] === tile),
      );

      expect(misses.length > 0).toBe(Boolean(exercise.missed));

      for (const [, , to] of misses as [string, Space, Space][]) {
        // Next to a pillbug a tap on a tile takes it, so only the other spaces are misses.
        if (takes && position.board[to]) continue;

        const attempt = tapSpace(exercise, tapSpace(exercise, startAttempt(exercise), tile), to);
        expect(attempt).toMatchObject({ isSolved: false, feedback: exercise.missed, position });
      }
    });
  },
);

describe("claims in the exercises", () => {
  /** Positions after each solution. */
  const results = (id: ExerciseId) => {
    const exercise = exerciseOf(id);
    const { position } = startAttempt(exercise);

    return solutionsOf(exercise, position).map((move) => playByTapping(exercise, move).position);
  };

  it("queen: four tiles around her, fewer after any move", () => {
    expect(queenNeighbors(startAttempt(exerciseOf("queen")).position, WHITE)).toBe(4);

    for (const position of results("queen"))
      expect(queenNeighbors(position, WHITE)).toBeLessThan(4);
  });

  it.each(["spider", "grasshopper", "ant", "mosquito", "ladybug"] as const)(
    "%s: ends next to the black queen",
    (id) => {
      for (const { board, last } of results(id)) {
        const around = neighbors(last?.to as Space).map((space) => topTile(board, space));

        expect(around).toContainEqual([BLACK, "Q"]);
      }
    },
  );

  it("beetle: covers the black queen", () => {
    for (const { board } of results("beetle")) {
      expect(board["1,0"]).toEqual([
        [BLACK, "Q"],
        [WHITE, "B"],
      ]);
    }
  });

  it("win: surrounds the black queen", () => {
    expect(results("win").map(outcomeOf)).toEqual([WHITE]);
  });

  it("pillbug: the ant no longer touches the white queen", () => {
    const before = queenNeighbors(startAttempt(exerciseOf("pillbug")).position, WHITE) ?? 0;

    for (const position of results("pillbug")) {
      expect(queenNeighbors(position, WHITE)).toBe(before - 1);
    }
  });
});

describe("wrong taps", () => {
  const place = exerciseOf("place");
  const beetle = exerciseOf("beetle");

  it("asks for a tile from the tray first", () => {
    const attempt = tapSpace(place, startAttempt(place), "-2,0");

    expect(attempt.feedback).toBe("Pick a tile from your tray first.");
  });

  it("says why a tile cannot be placed somewhere and keeps it selected", () => {
    const picked = pickTile(startAttempt(place), "A");
    const attempt = tapSpace(place, picked, "1,-1");

    expect(attempt.feedback).toBe(place.illegal);
    expect(attempt.selection).toEqual({ kind: "tray", type: "A" });
  });

  it("puts a tile back into the tray on a second tap", () => {
    const attempt = pickTile(pickTile(startAttempt(place), "A"), "A");

    expect(attempt).toEqual(startAttempt(place));
  });

  it("names the tile to use", () => {
    const start = startAttempt(beetle);
    const hint = "Use your beetle here: tap it first.";

    expect(tapSpace(beetle, start, "-3,0").feedback).toBe(hint);
    expect(tapSpace(beetle, start, "1,-1")).toMatchObject({ selection: null, feedback: hint });
    expect(tapSpace(beetle, start, "2,0").feedback).toBe("This is a black tile. You play White.");
  });

  it("says that a tile is pinned", () => {
    const spider = exerciseOf("spider");

    expect(tapSpace(spider, startAttempt(spider), "1,0").feedback).toMatch(/^Pinned/);
  });

  it("deselects on a second tap and refuses spaces out of reach", () => {
    const selected = tapSpace(beetle, startAttempt(beetle), "0,0");

    expect(tapSpace(beetle, selected, "0,0")).toEqual(startAttempt(beetle));
    expect(tapSpace(beetle, selected, "3,0").feedback).toBe(beetle.illegal);
  });

  it("changes nothing once the exercise is solved", () => {
    const solved = tapSpace(beetle, tapSpace(beetle, startAttempt(beetle), "0,0"), "1,0");

    expect(topTile(solved.position.board, "1,0")).toEqual([WHITE, "B"]);
    expect(tapSpace(beetle, solved, "1,0")).toBe(solved);
    expect(pickTile(solved, "A")).toBe(solved);
  });
});
