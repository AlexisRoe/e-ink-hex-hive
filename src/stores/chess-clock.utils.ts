import {
  CLOCK_MINUTES,
  CLOCK_STEP_MS,
  CLOCK_UNDO_MS,
  type ClockMinutes,
  MINUTE_MS,
} from "@/config/app.config";
import { BLACK, WHITE } from "@/engine/hive.constants";
import type { Player } from "@/engine/hive.types";
import { isInt, isObject, isPair } from "@/storage/guards.utils";

/** Chess clock of a game. Both values are whole milliseconds. */
export interface ChessClock {
  /** Thinking time each player has. */
  limit: number;
  /** Time used by White and Black. */
  used: [number, number];
}

/** Longest limit accepted from storage. */
const LIMIT_MAX_MS = Math.max(...CLOCK_MINUTES) * MINUTE_MS;

const SECOND_MS = 1000;

/** Fresh clock for a new game, or null when the clock is off. */
export function createClock(minutes: ClockMinutes): ChessClock | null {
  return minutes === 0 ? null : { limit: minutes * MINUTE_MS, used: [0, 0] };
}

/** The stored clock, or null when it is missing or invalid. */
export function sanitizeClock(value: unknown): ChessClock | null {
  if (!isObject(value) || !isInt(value.limit, MINUTE_MS, LIMIT_MAX_MS)) return null;

  const { limit, used } = value;
  const isUsed = (time: unknown): time is number => isInt(time, 0, limit);

  return isPair(used, isUsed) ? { limit, used: [used[WHITE], used[BLACK]] } : null;
}

/** The clock with a new used time of `player`, never more than the limit. */
function withUsed(clock: ChessClock, player: Player, time: number): ChessClock {
  const used: [number, number] = [...clock.used];
  used[player] = Math.min(clock.limit, Math.round(time));

  return { ...clock, used };
}

/** Adds `elapsed` milliseconds to the time used by `player`. */
export function chargeClock(clock: ChessClock, player: Player, elapsed: number): ChessClock {
  return withUsed(clock, player, clock.used[player] + elapsed);
}

/** Time left for `player` in milliseconds. */
export function timeLeft(clock: ChessClock, player: Player): number {
  return clock.limit - clock.used[player];
}

/** Player whose time is up, or null. */
export function timedOutPlayer(clock: ChessClock | undefined): Player | null {
  if (!clock) return null;

  return [WHITE, BLACK].find((player) => timeLeft(clock, player) <= 0) ?? null;
}

/** Gives `player`, whose time was up, a little time to go on after an undo. */
export function reviveClock(clock: ChessClock, player: Player): ChessClock {
  return withUsed(clock, player, clock.limit - CLOCK_UNDO_MS);
}

/** Milliseconds until the time left reaches the next full step, where the display can change. */
export function msToNextStep(left: number): number {
  return left % CLOCK_STEP_MS || CLOCK_STEP_MS;
}

/** Time left as shown: started minutes ("12 min"), in the last minute steps of ten seconds. */
export function formatTimeLeft(left: number): string {
  const shown = Math.ceil(left / CLOCK_STEP_MS) * CLOCK_STEP_MS;

  return shown < MINUTE_MS ? `${shown / SECOND_MS} s` : `${Math.ceil(shown / MINUTE_MS)} min`;
}
