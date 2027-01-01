import { useMemo, useState } from "react";
import { BLACK, WHITE } from "@/engine/hive.constants";
import type { Player } from "@/engine/hive.types";
import { Board } from "@/features/board/board.component";
import { selectedSpace } from "@/features/board/board-tap.utils";
import { useBoardView } from "@/features/board/board-view.hook";
import { StackPeek } from "@/features/board/stack-peek.component";
import { DialogFlipContext } from "@/features/dialogs/dialog-flip.hook";
import { HistoryDialog } from "@/features/dialogs/history-dialog.component";
import { RulesDialog } from "@/features/dialogs/rules-dialog.component";
import { SettingsDialog } from "@/features/dialogs/settings-dialog.component";
import {
  ConfirmClearDialog,
  ConfirmNewDialog,
  GameOverDialog,
  MenuDialog,
} from "@/features/dialogs/simple-dialogs.component";
import { panelView } from "@/features/panel/panel-view.utils";
import { PlayerPanel } from "@/features/panel/player-panel.component";
import { type ReplayGame, replayOfEntry, replayOfGame } from "@/features/replay/replay.utils";
import { ReplayView } from "@/features/replay/replay-view.component";
import type { Tool } from "@/features/toolbar/toolbar.component";
import { TransferDialog } from "@/features/transfer/transfer-dialog.component";
import { usePwaAutoUpdate } from "@/hooks/pwa-update.hook";
import { useScreenRefresh } from "@/hooks/screen-refresh.hook";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { useThemeEffect } from "@/hooks/theme.hook";
import { useViewport } from "@/hooks/viewport.hook";
import { useHistoryStore } from "@/stores/history.store";
import { useSettingsStore } from "@/stores/settings.store";
import { useGameController } from "./game-controller.hook";

/** The game screen: Black's panel, the board, White's panel, plus dialogs. */
export function App() {
  usePwaAutoUpdate();
  const settings = useSettingsStore();
  const historyEntries = useHistoryStore((state) => state.entries);
  const controller = useGameController();
  const { game, position, outcome, openDialog, closeDialog } = controller;
  const [replay, setReplay] = useState<ReplayGame | null>(null);
  const [showAllGames, setShowAllGames] = useState(false);
  // The dialog that started a replay waits, open but not shown, so the chess clock stands still.
  const dialog = replay === null ? controller.dialog : null;
  const occupied = useMemo(() => Object.keys(position.board), [position.board]);
  const boardView = useBoardView(occupied, game.id, useViewport());
  const screenRefresh = useScreenRefresh(position.turnsTaken, settings.autoRefresh);
  const { peek } = controller;
  const peekStack = peek === null ? undefined : position.board[peek];

  useThemeEffect(settings.theme);

  const onTool = useStableCallback((tool: Tool, player: Player) => {
    const actions: Record<Tool, () => void> = {
      undo: controller.undo,
      zoomOut: boardView.zoomOut,
      zoomIn: boardView.zoomIn,
      center: boardView.center,
      refresh: screenRefresh.refresh,
      menu: () => controller.openMenu(player),
    };
    actions[tool]();
  });

  /** Status line, tools and tray of `player`. */
  const panel = (player: Player) => (
    <PlayerPanel
      player={player}
      name={game.names[player]}
      view={panelView(
        {
          position,
          expansions: game.expansions,
          outcome,
          resigned: game.resigned,
          clock: game.clock,
          names: game.names,
          selection: controller.selection,
          notice: controller.notice,
        },
        player,
      )}
      flip={settings.flip && player === BLACK}
      onPick={controller.onPick}
      onPass={controller.onPass}
      onTool={onTool}
      canUndo={controller.canUndo}
      canZoomIn={boardView.canZoomIn}
      canZoomOut={boardView.canZoomOut}
    />
  );

  return (
    <>
      <main className="app" inert={replay !== null}>
        {panel(BLACK)}
        <div className="board-area">
          <Board
            areaRef={boardView.areaRef}
            view={boardView.view}
            position={position}
            selected={selectedSpace(controller.selection)}
            targets={controller.targets}
            takeable={controller.takeable}
            flipBlack={settings.flip}
            background={settings.background}
            onView={boardView.setManualView}
            onTap={controller.onTap}
            onHold={controller.onHold}
          />
          {peek !== null && peekStack && (
            <StackPeek
              stack={peekStack}
              atBottom={boardView.isInUpperHalf(peek)}
              flip={settings.flip && position.turn === BLACK}
              onClose={controller.closePeek}
            />
          )}
        </div>
        {panel(WHITE)}
      </main>
      {replay !== null && (
        <ReplayView
          game={replay}
          flip={settings.flip}
          opener={controller.dialogPlayer}
          background={settings.background}
          onClose={() => setReplay(null)}
        />
      )}
      <DialogFlipContext.Provider
        value={{
          flipped: settings.flip && controller.dialogPlayer === BLACK,
          canTurn: settings.flip,
          turn: controller.turnDialog,
        }}
      >
        {dialog === "menu" && (
          <MenuDialog
            names={game.names}
            canResign={outcome === null && game.moves.length > 0}
            onNew={controller.askNew}
            onHistory={() => openDialog("history")}
            onSettings={() => openDialog("settings")}
            onRules={() => openDialog("rules")}
            onTransfer={() => openDialog("transfer")}
            onResign={controller.resign}
            onClose={closeDialog}
          />
        )}
        {dialog === "askNew" && (
          <ConfirmNewDialog onNew={controller.startNew} onClose={closeDialog} />
        )}
        {dialog === "over" && outcome !== null && (
          <GameOverDialog
            game={game}
            outcome={outcome}
            onNew={controller.startNew}
            onHistory={() => openDialog("history")}
            onReplay={() => setReplay(replayOfGame(game, outcome))}
            onClose={closeDialog}
          />
        )}
        {dialog === "history" && (
          <HistoryDialog
            entries={historyEntries}
            showAll={showAllGames}
            onShowAll={setShowAllGames}
            onReplay={(entry) => setReplay(replayOfEntry(entry))}
            onAskClear={() => openDialog("askClear")}
            onClose={closeDialog}
          />
        )}
        {dialog === "askClear" && (
          <ConfirmClearDialog
            onClear={controller.clearHistory}
            onCancel={() => openDialog("history")}
          />
        )}
        {dialog === "settings" && (
          <SettingsDialog
            settings={settings}
            onSave={controller.saveSettings}
            onClose={closeDialog}
          />
        )}
        {dialog === "rules" && <RulesDialog onClose={closeDialog} />}
        {dialog === "transfer" && (
          <TransferDialog onImport={controller.importBackup} onClose={closeDialog} />
        )}
      </DialogFlipContext.Provider>
      {screenRefresh.frame && (
        <div className={`refresh ${screenRefresh.frame}`} aria-hidden="true" />
      )}
    </>
  );
}
