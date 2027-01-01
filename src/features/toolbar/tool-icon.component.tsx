import {
  IconArrowBackUp,
  IconFocusCentered,
  IconMenu2,
  IconRotateClockwise,
  IconZoomIn,
  IconZoomOut,
} from "e-ink-ui-lib";
import type { Tool } from "./toolbar.component";

/** Library icon per tool. */
const ICONS = {
  undo: IconArrowBackUp,
  zoomOut: IconZoomOut,
  zoomIn: IconZoomIn,
  center: IconFocusCentered,
  refresh: IconRotateClockwise,
  menu: IconMenu2,
} satisfies Readonly<Record<Tool, unknown>>;

/** Icon of a tool button. */
export function ToolIcon({ tool }: { tool: Tool }) {
  const Icon = ICONS[tool];

  return <Icon size={28} stroke={2.3} aria-hidden="true" />;
}
