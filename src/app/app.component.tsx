import { useMemo } from "react";
import { BLACK, WHITE } from "@/engine/hive.constants";
import type { Player } from "@/engine/hive.types";
import { Board } from "@/features/board/board.component";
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
import { Toolbar } from "@/features/toolbar/toolbar.component";
import { usePwaAutoUpdate } from "@/hooks/pwa-update.hook";
import { useScreenRefresh } from "@/hooks/screen-refresh.hook";
import { useThemeEffect } from "@/hooks/theme.hook";
import { useViewport } from "@/hooks/viewport.hook";
import { useHistoryStore } from "@/stores/history.store";
import { useSettingsStore } from "@/stores/settings.store";
import { useGameController } from "./game-controller.hook";

/** The game screen: Black's panel, the board with its toolbar, White's panel, plus dialogs. */
export function App() {
  usePwaAutoUpdate();
  const settings = useSettingsStore();
  const historyEntries = useHistoryStore((state) => state.entries);
  const controller = useGameController();
  const { game, position, outcome, dialog, openDialog, closeDialog } = controller;
  const occupied = useMemo(() => Object.keys(position.board), [position.board]);
  const boardView = useBoardView(occupied, game.id, useViewport());
  const screenRefresh = useScreenRefresh(position.turnsTaken, settings.autoRefresh);
  const { peek } = controller;
  const peekStack = peek === null ? undefined : position.board[peek];

  useThemeEffect(settings.theme);

  /** Status line and tray of `player`. */
  const panel = (player: Player) => (
    <PlayerPanel
      player={player}
      name={game.names[player]}
      view={panelView(
        {
          position,
          outcome,
          resigned: game.resigned,
          names: game.names,
          selection: controller.selection,
          notice: controller.notice,
        },
        player,
      )}
      flip={settings.flip && player === BLACK}
      onPick={controller.onPick}
      onPass={controller.onPass}
    />
  );

  return (
    <>
      <main className="app">
        {panel(BLACK)}
        <div className="middle">
          <div className="board-area">
            <Board
              areaRef={boardView.areaRef}
              view={boardView.view}
              position={position}
              selected={controller.selection?.kind === "board" ? controller.selection.from : null}
              targets={controller.targets}
              flipBlack={settings.flip}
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
          <Toolbar
            canUndo={controller.canUndo}
            canZoomIn={boardView.canZoomIn}
            canZoomOut={boardView.canZoomOut}
            onUndo={controller.undo}
            onMenu={controller.openMenu}
            onZoomIn={boardView.zoomIn}
            onZoomOut={boardView.zoomOut}
            onCenter={boardView.center}
            onRefresh={screenRefresh.refresh}
          />
        </div>
        {panel(WHITE)}
      </main>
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
            onClose={closeDialog}
          />
        )}
        {dialog === "history" && (
          <HistoryDialog
            entries={historyEntries}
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
      </DialogFlipContext.Provider>
      {screenRefresh.frame && (
        <div className={`refresh ${screenRefresh.frame}`} aria-hidden="true" />
      )}
    </>
  );
}
