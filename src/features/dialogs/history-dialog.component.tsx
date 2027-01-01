import { Button, Checkbox, Table } from "e-ink-ui-lib";
import { BLACK, TURNS_PER_ROUND, WHITE } from "@/engine/hive.constants";
import { Chip } from "@/features/panel/icons.component";
import { StepIcon } from "@/features/replay/step-icon.component";
import { type HistoryEntry, visibleHistory, winStats } from "@/stores/history.store";
import { Modal } from "./modal.component";
import { formatEnded, historyResultText, plural } from "./result-text.utils";

/** Props of {@link HistoryDialog}. */
interface HistoryDialogProps {
  /** Recorded games, oldest first. */
  entries: readonly HistoryEntry[];
  /** Also list games that were not played to the end. */
  showAll: boolean;
  /** Switches the list between all and fully played games. */
  onShowAll: (showAll: boolean) => void;
  /** Replays a game whose moves are known. */
  onReplay: (entry: HistoryEntry) => void;
  /** Asks to confirm clearing the history. */
  onAskClear: () => void;
  /** Closes the dialog. */
  onClose: () => void;
}

/**
 * Recorded games, newest first, with wins per colour. Shows only fully played
 * games until "Show all games" is switched on.
 */
export function HistoryDialog({
  entries,
  showAll,
  onShowAll,
  onReplay,
  onAskClear,
  onClose,
}: HistoryDialogProps) {
  const visible = visibleHistory(entries, showAll);
  const { wins, draws } = winStats(visible);

  return (
    <Modal title="Game history" onClose={onClose} list>
      <p className="stats" data-testid="stats">
        Games: <b>{visible.length}</b> · <Chip player={WHITE} /> White:{" "}
        <b>{plural(wins[WHITE], "win")}</b> · <Chip player={BLACK} /> Black:{" "}
        <b>{plural(wins[BLACK], "win")}</b> · <b>{plural(draws, "draw")}</b>
      </p>
      <Checkbox checked={showAll} onChange={onShowAll}>
        Show all games
      </Checkbox>
      {visible.length ? (
        <div className="scroll">
          <Table stickyHeader wrap>
            <Table.Head>
              <Table.HeaderCell className="n">#</Table.HeaderCell>
              <Table.HeaderCell>Ended</Table.HeaderCell>
              <Table.HeaderCell>White vs Black</Table.HeaderCell>
              <Table.HeaderCell>Result</Table.HeaderCell>
              <Table.HeaderCell className="n rounds">Rounds</Table.HeaderCell>
              <Table.HeaderCell className="n">Replay</Table.HeaderCell>
            </Table.Head>
            <Table.Body>
              {[...visible].reverse().map((entry) => (
                <Table.Row key={entry.n} selectable={false}>
                  <Table.Cell className="n">{entry.n}</Table.Cell>
                  <Table.Cell>{formatEnded(entry.end)}</Table.Cell>
                  <Table.Cell>
                    {entry.names[WHITE]} vs {entry.names[BLACK]}
                  </Table.Cell>
                  <Table.Cell>{historyResultText(entry)}</Table.Cell>
                  <Table.Cell className="n rounds">
                    {Math.ceil(entry.turns / TURNS_PER_ROUND)}
                  </Table.Cell>
                  <Table.Cell className="n">
                    {entry.moves && (
                      <button
                        type="button"
                        className="play"
                        aria-label={`Replay game ${entry.n}`}
                        onClick={() => onReplay(entry)}
                      >
                        <StepIcon step="forward" />
                      </button>
                    )}
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </div>
      ) : (
        <p>
          {entries.length
            ? "No fully played games yet."
            : "No games yet. Finished and abandoned games appear here."}
        </p>
      )}
      <div className="row">
        <Button onClick={onClose}>Close</Button>
        {entries.length > 0 && (
          <Button.Outlined size="sm" onClick={onAskClear}>
            Clear history
          </Button.Outlined>
        )}
      </div>
    </Modal>
  );
}
