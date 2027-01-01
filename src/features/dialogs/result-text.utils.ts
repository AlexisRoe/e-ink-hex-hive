import type { Outcome } from "@/engine/hive.types";
import { opponent } from "@/engine/position.utils";
import type { FinishHow, HistoryEntry } from "@/stores/history.store";

/** "1 win" / "3 wins" style plural. */
export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** Short date and time of a history entry, in the device locale. */
export function formatEnded(timestamp: number): string {
  const ended = new Date(timestamp);
  const day = ended.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const time = ended.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

  return `${day} ${time}`;
}

/** Result column of a history row, e.g. "Ann won by resignation". */
export function historyResultText({
  outcome,
  how,
  names,
}: Pick<HistoryEntry, "outcome" | "how" | "names">): string {
  if (outcome === null) return "Not finished";

  if (outcome === "draw") return "Draw";

  if (how === "resigned") return `${names[outcome]} won by resignation`;

  return how === "time" ? `${names[outcome]} won on time` : `${names[outcome]} won`;
}

/** Title and explanation of a finished game. */
export function gameEndText(
  outcome: Outcome,
  how: FinishHow,
  names: readonly [string, string],
): { title: string; reason: string } {
  if (outcome === "draw") return { title: "Draw", reason: "Both queens are surrounded." };

  const title = `${names[outcome]} wins`;
  const loser = names[opponent(outcome)];

  if (how === "resigned") return { title, reason: `${loser} resigned.` };

  if (how === "time") return { title, reason: `${loser} ran out of time.` };

  return { title, reason: `The queen of ${loser} is surrounded.` };
}
