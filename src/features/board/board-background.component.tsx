import { memo, type ReactNode } from "react";
import type { BoardBackground } from "@/config/app.config";
import type { Board } from "@/engine/hive.types";
import { hexagonPoints } from "@/features/tiles/hexagon.utils";
import { SPACE_RADIUS } from "@/features/tiles/tile.constants";
import { PAPER, PATTERN } from "@/styles/theme.constants";
import { atSpace } from "./board-tiles.component";
import type { View } from "./board-view.utils";

/** Id of the SVG pattern. */
const PATTERN_ID = "board-pattern";

/** Size of one repeat in board units: one space wide, two rows high. */
const REPEAT = { width: SPACE_RADIUS * Math.sqrt(3), height: SPACE_RADIUS * 3 };

/** Corner distance of the blank area under a tile, which keeps the pattern off the hive. */
const CLEARING_RADIUS = 114;

/** Drawing of one repeat; (0, 0) is the centre of a space. Lines are 1 to 2 pixels wide. */
const DRAWINGS: Readonly<Record<Exclude<BoardBackground, "plain">, ReactNode>> = {
  honeycomb: (
    <path d="M0 100V200M86.6 50V-50M0 100L86.6 50L173.2 100M0 200L86.6 250L173.2 200M86.6 250V300M86.6 50V0" />
  ),
  dots: (
    <g fill={PATTERN} stroke="none">
      <circle r={7} />
      <circle cx={173.2} r={7} />
      <circle cy={300} r={7} />
      <circle cx={173.2} cy={300} r={7} />
      <circle cx={86.6} cy={150} r={7} />
    </g>
  ),
  meadow: (
    <path d="M40 78Q38 58 26 46M44 78Q44 54 46 38M48 78Q52 60 64 52M118 214Q116 196 106 186M122 214Q123 190 128 176M126 214Q132 200 142 194M28 232C36 216 54 214 64 220C56 234 40 238 28 232M28 232L50 224M118 112C122 96 138 90 150 94C146 110 132 118 118 112M118 112L138 101" />
  ),
  waves: (
    <path d="M0 24C50 10 120 40 173.2 24M0 74C40 66 60 92 90 92S140 66 173.2 74M0 124C40 130 60 108 90 108S140 130 173.2 124M0 176C60 160 110 190 173.2 176M0 226C50 236 120 212 173.2 226M0 276C60 286 110 262 173.2 276" />
  ),
};

/** Props of {@link BoardBackdrop}. */
interface BoardBackdropProps {
  /** Chosen pattern. */
  background: BoardBackground;
  /** Visible part of the board; the pattern moves with it. */
  view: View;
}

/** Faint pattern behind the hive. Repaints only when the view changes. */
export const BoardBackdrop = memo(function BoardBackdrop({ background, view }: BoardBackdropProps) {
  if (background === "plain") return null;

  return (
    <g data-testid="backdrop">
      <pattern
        id={PATTERN_ID}
        patternUnits="userSpaceOnUse"
        width={REPEAT.width}
        height={REPEAT.height}
        patternTransform={`translate(${view.x} ${view.y}) scale(${view.scale})`}
      >
        <g fill="none" stroke={PATTERN} strokeWidth={3} strokeLinecap="round">
          {DRAWINGS[background]}
        </g>
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${PATTERN_ID})`} />
    </g>
  );
});

/** Blank paper under and around every tile, so the pattern never touches the hive. */
export function Clearing({ board }: { board: Board }) {
  return Object.keys(board).map((space) => (
    <polygon
      key={space}
      transform={atSpace(space)}
      points={hexagonPoints(CLEARING_RADIUS)}
      fill={PAPER}
    />
  ));
}
