import type { Outcome, Player } from "@/engine/hive.types";
import { opponent } from "@/engine/position.utils";
import type { HistoryEntry } from "@/stores/history.store";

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
export function historyResultText({ outcome, how, names }: HistoryEntry): string {
  if (outcome === null) return "Not finished";

  if (outcome === "draw") return "Draw";

  return how === "resigned" ? `${names[outcome]} won by resignation` : `${names[outcome]} won`;
}

/** Title and explanation of a finished game. */
export function gameEndText(
  outcome: Outcome,
  resigned: Player | null,
  names: readonly [string, string],
): { title: string; reason: string } {
  if (outcome === "draw") return { title: "Draw", reason: "Both queens are surrounded." };

  return {
    title: `${names[outcome]} wins`,
    reason:
      resigned === null
        ? `The queen of ${names[opponent(outcome)]} is surrounded.`
        : `${names[resigned]} resigned.`,
  };
}
