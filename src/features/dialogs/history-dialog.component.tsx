import { useState } from "react";
import { BLACK, TURNS_PER_ROUND, WHITE } from "@/engine/hive.constants";
import { Chip } from "@/features/panel/icons.component";
import { type HistoryEntry, visibleHistory, winStats } from "@/stores/history.store";
import { Modal } from "./modal.component";
import { formatEnded, historyResultText, plural } from "./result-text.utils";

/** Props of {@link HistoryDialog}. */
interface HistoryDialogProps {
  /** Recorded games, oldest first. */
  entries: readonly HistoryEntry[];
  /** Asks to confirm clearing the history. */
  onAskClear: () => void;
  /** Closes the dialog. */
  onClose: () => void;
}

/**
 * Recorded games, newest first, with wins per colour. Shows only fully played
 * games until "Show all games" is switched on.
 */
export function HistoryDialog({ entries, onAskClear, onClose }: HistoryDialogProps) {
  const [showAll, setShowAll] = useState(false);
  const visible = visibleHistory(entries, showAll);
  const { wins, draws } = winStats(visible);

  return (
    <Modal title="Game history" onClose={onClose} list>
      <p className="stats" data-testid="stats">
        Games: <b>{visible.length}</b> · <Chip player={WHITE} /> White:{" "}
        <b>{plural(wins[WHITE], "win")}</b> · <Chip player={BLACK} /> Black:{" "}
        <b>{plural(wins[BLACK], "win")}</b> · <b>{plural(draws, "draw")}</b>
      </p>
      <label className="check">
        <input
          type="checkbox"
          checked={showAll}
          onChange={(event) => setShowAll(event.target.checked)}
        />
        Show all games
      </label>
      {visible.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th className="n">#</th>
                <th>Ended</th>
                <th>White vs Black</th>
                <th>Result</th>
                <th className="n">Rounds</th>
              </tr>
            </thead>
            <tbody>
              {[...visible].reverse().map((entry) => (
                <tr key={entry.n}>
                  <td className="n">{entry.n}</td>
                  <td>{formatEnded(entry.end)}</td>
                  <td>
                    {entry.names[WHITE]} vs {entry.names[BLACK]}
                  </td>
                  <td>{historyResultText(entry)}</td>
                  <td className="n">{Math.ceil(entry.turns / TURNS_PER_ROUND)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>
          {entries.length
            ? "No fully played games yet."
            : "No games yet. Finished and abandoned games appear here."}
        </p>
      )}
      <div className="row">
        <button type="button" className="pri" onClick={onClose}>
          Close
        </button>
        {entries.length > 0 && (
          <button type="button" className="sm" onClick={onAskClear}>
            Clear history
          </button>
        )}
      </div>
    </Modal>
  );
}
