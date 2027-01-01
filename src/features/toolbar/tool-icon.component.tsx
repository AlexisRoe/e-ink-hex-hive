import type { Tool } from "./toolbar.component";

/** Circle and handle of the magnifying glass. */
const LENS = "M16.5 16.5L22 22M18.5 10.5A8 8 0 1 1 2.5 10.5A8 8 0 1 1 18.5 10.5";

/** Line drawing per tool, on a 24 × 24 grid. */
const PATHS: Readonly<Record<Tool, string>> = {
  undo: "M8 3.5L3 8.5L8 13.5M3 8.5H14.5A6 6 0 0 1 14.5 20.5H7",
  zoomOut: `${LENS}M7 10.5H14`,
  zoomIn: `${LENS}M7 10.5H14M10.5 7V14`,
  center:
    "M2.5 8V2.5H8M16 2.5H21.5V8M21.5 16V21.5H16M8 21.5H2.5V16M12 7L16.3 9.5V14.5L12 17L7.7 14.5V9.5Z",
  refresh: "M20.5 3V8.5H15M20 8.5A9 9 0 1 0 21 13",
  menu: "M3 5H21M3 12H21M3 19H21",
};

/** Icon of a tool button. */
export function ToolIcon({ tool }: { tool: Tool }) {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={PATHS[tool]}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
