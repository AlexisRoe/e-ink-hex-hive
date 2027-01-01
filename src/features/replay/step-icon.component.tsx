import type { ReplayStep } from "./replay.hook";

/** Line drawing per step, on a 24 × 24 grid. */
const PATHS: Readonly<Record<ReplayStep, string>> = {
  first: "M5 4V20M19 4L9 12L19 20Z",
  back: "M17 4L7 12L17 20Z",
  forward: "M7 4L17 12L7 20Z",
  last: "M19 4V20M5 4L15 12L5 20Z",
};

/** Icon of a button that moves through a replay. */
export function StepIcon({ step }: { step: ReplayStep }) {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={PATHS[step]}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
