import type { Space } from "@/engine/hive.types";
import { Hive } from "@/features/board/board.component";
import {
  selectedSpace,
  selectionTakeable,
  selectionTargets,
} from "@/features/board/board-tap.utils";
import { atSpace } from "@/features/board/board-tiles.component";
import { INK, PAPER } from "@/styles/theme.constants";
import type { Picture } from "./guide.types";
import { arrowAlong, pictureViewBox } from "./guide-picture.utils";
import { sketchPosition } from "./sketch.utils";

/** Cross in the middle of an empty space, or in the corner of a tile. */
function Cross({ space, isOnTile }: { space: Space; isOnTile: boolean }) {
  return (
    <g data-crossed={space} transform={atSpace(space)}>
      <g transform={isOnTile ? "translate(-54 -58)" : undefined}>
        {isOnTile && <circle r={31} fill={PAPER} stroke={INK} strokeWidth={6} />}
        <path
          d={isOnTile ? "M-13 -13L13 13M13 -13L-13 13" : "M-30 -30L30 30M30 -30L-30 30"}
          stroke={INK}
          strokeWidth={isOnTile ? 8 : 12}
        />
      </g>
    </g>
  );
}

/** Line with a tip, framed in paper color so that it stands out on every tile. */
function PathArrow({ path }: { path: readonly Space[] }) {
  const arrow = arrowAlong(path);

  if (!arrow) return null;

  const { points, tip, angle } = arrow;

  return [
    { color: PAPER, width: 26 },
    { color: INK, width: 10 },
  ].map(({ color, width }) => (
    <g key={color} fill="none" stroke={color} strokeWidth={width} strokeLinejoin="round">
      <polyline points={points} />
      <path
        d="M-28 -24L0 0L-28 24"
        transform={`translate(${tip.x.toFixed(2)} ${tip.y.toFixed(2)}) rotate(${angle.toFixed(2)})`}
      />
    </g>
  ));
}

/** Props of {@link GuidePicture}. */
interface GuidePictureProps {
  /** Position and marks. */
  picture: Picture;
  /** It shares the row with a second picture. */
  isHalf: boolean;
}

/** A small board that cannot be played on, drawn like the real one. */
export function GuidePicture({ picture, isHalf }: GuidePictureProps) {
  const { alt, caption, selection = null, last = null, crossed = [], path = [] } = picture;
  const position = sketchPosition(picture.board, last);
  const targets = selectionTargets(position, selection);
  const spaces = [
    ...Object.keys(position.board),
    ...targets,
    ...crossed,
    ...(last?.from ? [last.from] : []),
  ];

  return (
    <figure>
      <svg
        viewBox={pictureViewBox(spaces, isHalf)}
        // Close to its caption.
        preserveAspectRatio={caption ? "xMidYMax" : "xMidYMid"}
        role="img"
        aria-label={alt}
      >
        <Hive
          position={position}
          selected={selectedSpace(selection)}
          targets={targets}
          takeable={selectionTakeable(position, selection)}
          flipBlack={false}
        />
        {crossed.map((space) => (
          <Cross key={space} space={space} isOnTile={space in position.board} />
        ))}
        <PathArrow path={path} />
      </svg>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
