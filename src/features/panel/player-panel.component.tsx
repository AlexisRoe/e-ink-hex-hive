import { memo } from "react";
import { TILE_NAMES, WHITE } from "@/engine/hive.constants";
import type { Player, TileType } from "@/engine/hive.types";
import { EmptyTile } from "@/features/tiles/empty-tile.component";
import { TileIcon } from "@/features/tiles/tile.component";
import { type Tool, Toolbar, type ToolState } from "@/features/toolbar/toolbar.component";
import { type PanelView, samePanelView, type TrayItem } from "./panel-view.utils";

/** Most places a tray shows in one row at full size on small screens. */
const ROOMY_TRAY_PLACES = 5;

/** Props of {@link PlayerPanel}. */
interface PlayerPanelProps extends ToolState {
  /** Owner of the panel. */
  player: Player;
  /** Player name. */
  name: string;
  /** Content from `panelView`. */
  view: PanelView;
  /** Turn the panel upside down (face-to-face play). */
  flip: boolean;
  /** The player picked a tile from the tray. */
  onPick: (type: TileType) => void;
  /** The player passes. */
  onPass: () => void;
  /** The player tapped a tool. */
  onTool: (tool: Tool, player: Player) => void;
}

/** One tile type in the tray with the number of tiles left. */
function TrayButton({
  item: { type, count, isPlayable, isSelected },
  player,
  onPick,
}: {
  item: TrayItem;
  player: Player;
  onPick: (type: TileType) => void;
}) {
  return (
    <button
      type="button"
      className={count ? "tray-tile" : "tray-tile used"}
      disabled={!isPlayable}
      aria-pressed={isSelected}
      aria-label={`${TILE_NAMES[type]}, ${count} left`}
      onClick={() => onPick(type)}
    >
      {count ? <TileIcon player={player} type={type} /> : <EmptyTile />}
      <span className="tray-name">{TILE_NAMES[type]}</span>
      <span className="tray-count">{count}</span>
    </button>
  );
}

/** Props of {@link Tray}. */
interface TrayProps {
  /** Places of the tray. */
  items: readonly TrayItem[];
  /** Owner of the tiles. */
  player: Player;
  /** The player picked a tile. */
  onPick: (type: TileType) => void;
}

/** The tiles a player has not placed yet. */
export function Tray({ items, player, onPick }: TrayProps) {
  return (
    <div className={items.length > ROOMY_TRAY_PLACES ? "tray many" : "tray"}>
      {items.map((item) => (
        <TrayButton key={item.type} item={item} player={player} onPick={onPick} />
      ))}
    </div>
  );
}

/**
 * Status line, tools and tray of one player. Re-renders only when its own content
 * changes, so the other player's panel is never touched.
 */
export const PlayerPanel = memo(
  function PlayerPanel({
    player,
    name,
    view,
    flip,
    onPick,
    onPass,
    onTool,
    canUndo,
    canZoomIn,
    canZoomOut,
  }: PlayerPanelProps) {
    const className = ["panel", view.isActive && "on", flip && "flip", player !== WHITE && "top"]
      .filter(Boolean)
      .join(" ");

    return (
      <section className={className} aria-label={player === WHITE ? "White" : "Black"}>
        <div className="head">
          <div className="status">
            <b>{name}</b>
            <span className="msg" aria-live="polite">
              {view.message}
            </span>
            {view.canPass && (
              <button type="button" onClick={onPass}>
                Pass
              </button>
            )}
            <span className="info">
              {!view.canPass && view.queen && <span>{view.queen}</span>}
              {view.time && (
                <span className="time" role="timer" aria-label="Time left">
                  {view.time}
                </span>
              )}
            </span>
          </div>
          <Toolbar
            canUndo={canUndo}
            canZoomIn={canZoomIn}
            canZoomOut={canZoomOut}
            onTool={(tool) => onTool(tool, player)}
          />
        </div>
        <Tray items={view.tray} player={player} onPick={onPick} />
      </section>
    );
  },
  (prev, next) =>
    prev.name === next.name &&
    prev.flip === next.flip &&
    prev.onPick === next.onPick &&
    prev.onPass === next.onPass &&
    prev.onTool === next.onTool &&
    prev.canUndo === next.canUndo &&
    prev.canZoomIn === next.canZoomIn &&
    prev.canZoomOut === next.canZoomOut &&
    samePanelView(prev.view, next.view),
);
