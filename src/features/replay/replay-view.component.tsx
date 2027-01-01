import { useEffect, useRef } from "react";
import type { BoardBackground } from "@/config/app.config";
import { BLACK, WHITE } from "@/engine/hive.constants";
import type { Player } from "@/engine/hive.types";
import { Board } from "@/features/board/board.component";
import { useBoardView } from "@/features/board/board-view.hook";
import { StackPeek } from "@/features/board/stack-peek.component";
import { useViewport } from "@/hooks/viewport.hook";
import { useReplay } from "./replay.hook";
import { type ReplayGame, replayMessage, replayTray } from "./replay.utils";
import { ReplayPanel } from "./replay-panel.component";

/** Props of {@link ReplayView}. */
interface ReplayViewProps {
  /** The game to replay; must keep its identity while the replay is open. */
  game: ReplayGame;
  /** Players sit face to face: Black's panel and tiles are upside down. */
  flip: boolean;
  /** Player who opened the replay; lists of stacks face them. */
  opener: Player;
  /** Pattern behind the hive. */
  background: BoardBackground;
  /** Ends the replay. */
  onClose: () => void;
}

/** The view is fixed, so panning and zooming do nothing. */
const keepView = () => {};

/**
 * Shows a recorded game turn by turn, on top of the running game, which stays as it is.
 * The view holds every space the game ever used and never moves.
 */
export function ReplayView({ game, flip, opener, background, onClose }: ReplayViewProps) {
  const replay = useReplay(game, onClose);
  const { position, turn, lastTurn, peek, setPeek } = replay;
  const boardView = useBoardView(replay.spaces, game.id, useViewport());
  const peekStack = peek === null ? undefined : position.board[peek];
  const viewRef = useRef<HTMLElement>(null);

  useEffect(() => {
    viewRef.current?.focus();
  }, []);

  /** Status line, controls and tray of `player`. */
  const panel = (player: Player) => (
    <ReplayPanel
      player={player}
      name={game.names[player]}
      message={replayMessage(game, turn, lastTurn)}
      turn={turn}
      lastTurn={lastTurn}
      tray={replayTray(position, game.expansions, player)}
      flip={flip && player === BLACK}
      onStep={replay.go}
      onClose={onClose}
    />
  );

  return (
    <section className="app replay" aria-label="Replay" tabIndex={-1} ref={viewRef}>
      {panel(BLACK)}
      <div className="board-area">
        <Board
          areaRef={boardView.areaRef}
          view={boardView.view}
          position={position}
          selected={null}
          targets={[]}
          takeable={[]}
          flipBlack={flip}
          background={background}
          onView={keepView}
          onTap={setPeek}
          onHold={setPeek}
        />
        {peek !== null && peekStack && (
          <StackPeek
            stack={peekStack}
            atBottom={boardView.isInUpperHalf(peek)}
            flip={flip && opener === BLACK}
            onClose={() => setPeek(null)}
          />
        )}
      </div>
      {panel(WHITE)}
    </section>
  );
}
