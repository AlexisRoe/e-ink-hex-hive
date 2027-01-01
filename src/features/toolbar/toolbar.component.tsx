/** Props of {@link Toolbar}. */
interface ToolbarProps {
  /** There is something to take back. */
  canUndo: boolean;
  /** False at the largest zoom. */
  canZoomIn: boolean;
  /** False at the smallest zoom. */
  canZoomOut: boolean;
  /** Takes back the last turn. */
  onUndo: () => void;
  /** Opens the menu. */
  onMenu: () => void;
  /** Zooms in. */
  onZoomIn: () => void;
  /** Zooms out. */
  onZoomOut: () => void;
  /** Shows the whole hive. */
  onCenter: () => void;
  /** Clears ghost images from the e-ink screen. */
  onRefresh: () => void;
}

/** Buttons both players share, next to the board. */
export function Toolbar(props: ToolbarProps) {
  return (
    <nav className="toolbar" aria-label="Game">
      <button type="button" disabled={!props.canUndo} onClick={props.onUndo}>
        Undo
      </button>
      <button type="button" onClick={props.onMenu}>
        Menu
      </button>
      <button
        type="button"
        aria-label="Zoom out"
        disabled={!props.canZoomOut}
        onClick={props.onZoomOut}
      >
        −
      </button>
      <button
        type="button"
        aria-label="Zoom in"
        disabled={!props.canZoomIn}
        onClick={props.onZoomIn}
      >
        +
      </button>
      <button type="button" onClick={props.onCenter}>
        Center
      </button>
      <button type="button" onClick={props.onRefresh}>
        Refresh
      </button>
    </nav>
  );
}
