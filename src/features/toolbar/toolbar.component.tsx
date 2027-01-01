import { ToolIcon } from "./tool-icon.component";

/** Actions that do not belong to a turn. */
export type Tool = "undo" | "zoomOut" | "zoomIn" | "center" | "refresh" | "menu";

/** Name of each tool, in display order. */
const TOOLS: readonly (readonly [Tool, string])[] = [
  ["undo", "Undo"],
  ["zoomOut", "Zoom out"],
  ["zoomIn", "Zoom in"],
  ["center", "Center"],
  ["refresh", "Refresh"],
  ["menu", "Menu"],
];

/** Which of the tools that can be unavailable are usable now. */
export interface ToolState {
  /** There is something to take back. */
  canUndo: boolean;
  /** False at the largest zoom. */
  canZoomIn: boolean;
  /** False at the smallest zoom. */
  canZoomOut: boolean;
}

/** Props of {@link Toolbar}. */
interface ToolbarProps extends ToolState {
  /** A tool was tapped. */
  onTool: (tool: Tool) => void;
}

/** Icon buttons in a player's panel. */
export function Toolbar({ canUndo, canZoomIn, canZoomOut, onTool }: ToolbarProps) {
  const isDisabled = (tool: Tool) =>
    (tool === "undo" && !canUndo) ||
    (tool === "zoomIn" && !canZoomIn) ||
    (tool === "zoomOut" && !canZoomOut);

  return (
    <div className="toolbar">
      {TOOLS.map(([tool, name]) => (
        <button
          key={tool}
          type="button"
          aria-label={name}
          title={name}
          disabled={isDisabled(tool)}
          onClick={() => onTool(tool)}
        >
          <ToolIcon tool={tool} />
        </button>
      ))}
    </div>
  );
}
