import type { ReactElement } from "react";
import type { TileType } from "@/engine/hive.types";

/** Props of {@link Insect}. */
interface InsectProps {
  /** Tile type to draw. */
  type: TileType;
  /** Colour of the body. */
  ink: string;
  /** Colour of the tile behind it, for stripes and gaps. */
  ground: string;
}

/** Line width of legs and antennae. */
const LIMB_WIDTH = 7;

/** Queen bee: striped body, two open wings. */
function Bee({ ink, ground }: Omit<InsectProps, "type">) {
  return (
    <>
      <path d="M-18 -57L-8 -41M18 -57L8 -41" />
      <ellipse cx={-37} cy={1} rx={15} ry={30} transform="rotate(38 -37 1)" />
      <ellipse cx={37} cy={1} rx={15} ry={30} transform="rotate(-38 37 1)" />
      <g stroke="none" fill={ink}>
        <circle cy={-31} r={15} />
        <path d="M-13 -24C-24 -8 -26 8 -24 24C-21 42 -12 54 0 54C12 54 21 42 24 24C26 8 24 -8 13 -24Z" />
      </g>
      <path
        d="M-27 5H27M-27 21H27M-22 37H22"
        stroke={ground}
        strokeWidth={6}
        strokeLinecap="butt"
      />
    </>
  );
}

/** Beetle: horns and a split wing case. */
function Beetle({ ink, ground }: Omit<InsectProps, "type">) {
  return (
    <>
      <path d="M-14 -60C-22 -49 -17 -40 -7 -38M14 -60C22 -49 17 -40 7 -38" />
      <path d="M-28 -17L-49 -28M28 -17L49 -28M-34 10H-55M34 10H55M-28 34L-48 48M28 34L48 48" />
      <g stroke="none" fill={ink}>
        <ellipse cy={-32} rx={19} ry={14} />
        <path d="M-25 -14C-20 -24 -11 -28 0 -28C11 -28 20 -24 25 -14Z" />
        <path d="M-32 -10Q0 -25 32 -10C39 8 34 32 20 45Q0 62 -20 45C-34 32 -39 8 -32 -10Z" />
      </g>
      <path d="M-34 -11Q0 -27 34 -11M0 -18V56" stroke={ground} strokeWidth={6} />
    </>
  );
}

/** Spider: eight bent legs and a cross on its back. */
function Spider({ ink, ground }: Omit<InsectProps, "type">) {
  return (
    <>
      <path d="M-11 -18L-34 -35L-36 -59M11 -18L34 -35L36 -59M-14 -10L-47 -17L-61 -37M14 -10L47 -17L61 -37M-14 0L-47 8L-61 29M14 0L47 8L61 29M-12 8L-35 27V56M12 8L35 27V56" />
      <g stroke="none" fill={ink}>
        <circle cy={-13} r={16} />
        <circle cy={23} r={23} />
      </g>
      <path d="M0 11V35M-11 21H11" stroke={ground} strokeWidth={6} strokeLinecap="butt" />
    </>
  );
}

/** Grasshopper: long body and high hind legs. */
function Grasshopper({ ink, ground }: Omit<InsectProps, "type">) {
  return (
    <>
      <path d="M-7 -51C-14 -61 -24 -65 -37 -62M7 -51C14 -61 24 -65 37 -62" />
      <path d="M-11 -18L-32 -33M11 -18L32 -33M-14 10L-40 -22L-49 56M14 10L40 -22L49 56" />
      <g stroke="none" fill={ink}>
        <circle cy={-41} r={15} />
        <path d="M-7 -31C-15 -16 -17 2 -15 24C-13 43 -8 59 0 59C8 59 13 43 15 24C17 2 15 -16 7 -31Z" />
      </g>
      <path d="M0 -14V60" stroke={ground} strokeWidth={6} strokeLinecap="butt" />
    </>
  );
}

/** Soldier ant: three body parts, six legs, bent antennae. */
function Ant({ ink }: Omit<InsectProps, "type">) {
  return (
    <>
      <path d="M-7 -35L-17 -46L-29 -39M7 -35L17 -46L29 -39" />
      <path d="M-6 -8L-29 -18L-38 -37M6 -8L29 -18L38 -37M-6 -2L-36 2L-48 17M6 -2L36 2L48 17M-6 4L-27 21L-33 46M6 4L27 21L33 46" />
      <g stroke="none" fill={ink}>
        <ellipse cy={-27} rx={14} ry={13} />
        <ellipse cy={-3} rx={9} ry={15} />
        <ellipse cy={30} rx={17} ry={22} />
      </g>
    </>
  );
}

/** Drawing per tile type. */
const INSECTS: Readonly<Record<TileType, (props: Omit<InsectProps, "type">) => ReactElement>> = {
  Q: Bee,
  B: Beetle,
  S: Spider,
  G: Grasshopper,
  A: Ant,
};

/** The insect of a tile, drawn around the origin in board units. */
export function Insect({ type, ink, ground }: InsectProps) {
  const Drawing = INSECTS[type];

  return (
    <g
      fill="none"
      stroke={ink}
      strokeWidth={LIMB_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Drawing ink={ink} ground={ground} />
    </g>
  );
}
