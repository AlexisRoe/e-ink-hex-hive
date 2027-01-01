import { useState } from "react";
import { EXERCISES } from "./exercises.constants";
import type { ExerciseId } from "./guide.types";

/** What the guide shows: a page, the table of contents or an exercise. */
type GuideView = "page" | "contents" | "exercise";

/** State of the guide and the ways through it. */
export interface Guide {
  /** What is shown. */
  view: GuideView;
  /** Index of the current page; kept while an exercise is open. */
  page: number;
  /** Index of the current exercise. */
  exercise: number;
  /** Shows a page. */
  openPage: (index: number) => void;
  /** Shows the table of contents. */
  openContents: () => void;
  /** Starts the tutorial at an exercise. */
  openExercise: (id: ExerciseId) => void;
  /** Shows the next exercise; the last one has none. */
  nextExercise: () => void;
  /** Returns from the tutorial to the page it was opened from. */
  closeExercise: () => void;
}

/** Navigation of the guide. Starts at the first page; nothing is stored. */
export function useGuide(): Guide {
  const [state, setState] = useState<{ view: GuideView; page: number; exercise: number }>({
    view: "page",
    page: 0,
    exercise: 0,
  });
  const show = (change: Partial<typeof state>) => setState({ ...state, ...change });

  return {
    ...state,
    openPage: (page) => show({ view: "page", page }),
    openContents: () => show({ view: "contents" }),
    openExercise: (id) =>
      show({ view: "exercise", exercise: EXERCISES.findIndex((exercise) => exercise.id === id) }),
    nextExercise: () => show({ exercise: state.exercise + 1 }),
    closeExercise: () => show({ view: "page" }),
  };
}
