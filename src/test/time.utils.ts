import { act } from "@testing-library/react";
import { CLOCK_STEP_MS } from "@/config/app.config";

/** Lets fake time pass and React render after every step of the chess clock. */
export function passTime(ms: number): void {
  for (let left = ms; left > 0; left -= CLOCK_STEP_MS) {
    act(() => void vi.advanceTimersByTime(Math.min(left, CLOCK_STEP_MS)));
  }
}
