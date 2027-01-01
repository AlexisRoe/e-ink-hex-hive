import type { GuidePage } from "./guide.types";

/** Ends the text about each optional insect. */
const OPTIONAL_NOTE = "One per player, if switched on under Settings, Game.";

/** The pages of the guide in reading order. Pictures show White to move. */
export const GUIDE_PAGES: readonly GuidePage[] = [
  {
    id: "goal",
    title: "The goal",
    pictures: [
      {
        alt: "A black queen with tiles of both colors on all six sides",
        board: {
          "0,0": "bQ",
          "1,0": "wA",
          "1,-1": "bS",
          "0,-1": "wG",
          "-1,0": "bB",
          "-1,1": "wS",
          "0,1": "wA",
          "2,-1": "wQ",
        },
      },
    ],
    text: [
      "Surround the enemy queen bee. Here Black has lost: all six spaces around the black queen are filled. The color of the tiles does not matter.",
      "If one move surrounds both queens, the game is a draw.",
    ],
  },
  {
    id: "placing",
    title: "Placing tiles",
    exercise: "place",
    pictures: [
      {
        alt: "Dashed spaces that touch only white tiles; crosses where a black tile is next to them",
        board: { "0,0": "wS", "-1,0": "wQ", "1,0": "bG", "2,0": "bQ" },
        selection: { kind: "tray", type: "A" },
        crossed: ["1,-1", "0,1"],
      },
    ],
    text: [
      "Each turn you place one tile or move one. Tap a tile, then tap a dashed space.",
      "A new tile must touch your own color and no enemy tile. Only the first tile of each player is exempt.",
    ],
  },
  {
    id: "deadline",
    title: "Queen by turn four",
    pictures: [
      {
        alt: "White has three tiles but no queen in play; dashed spaces show where she can go",
        board: {
          "0,0": "wS",
          "-1,0": "wG",
          "-1,1": "wA",
          "1,0": "bA",
          "2,-1": "bQ",
          "2,0": "bS",
        },
        selection: { kind: "tray", type: "Q" },
      },
    ],
    text: [
      "Your queen must be in play by your fourth turn. Here it is White's fourth turn, so only the queen can be placed.",
      "You cannot move any tile until your queen is in play.",
    ],
  },
  {
    id: "queen",
    title: "Queen bee",
    exercise: "queen",
    pictures: [
      {
        alt: "The spaces next to the white queen that she can slide to",
        board: { "0,0": "wQ", "1,-1": "wS", "1,0": "bG", "2,-1": "bQ", "2,0": "bA" },
        selection: { kind: "board", from: "0,0" },
      },
    ],
    text: ["The queen slides one space along the edge of the hive."],
  },
  {
    id: "beetle",
    title: "Beetle",
    exercise: "beetle",
    pictures: [
      {
        alt: "The spaces and tiles next to a white beetle that it can move onto",
        board: { "0,0": "wB", "1,-1": "wQ", "1,0": "bQ", "2,-1": "bA", "2,0": "bS" },
        selection: { kind: "board", from: "0,0" },
      },
    ],
    text: [
      "The beetle moves one space. It can also climb on top of other tiles and walk across the hive.",
      "A tile under a beetle cannot move.",
    ],
  },
  {
    id: "spider",
    title: "Spider",
    exercise: "spider",
    pictures: [
      {
        alt: "An arrow around the hive, three spaces long, from a white spider to a dashed space",
        board: { "0,0": "wS", "1,0": "wQ", "2,0": "bG", "3,-1": "bQ", "2,1": "bA" },
        selection: { kind: "board", from: "0,0" },
        path: ["0,0", "1,-1", "2,-1", "3,-2"],
      },
    ],
    text: [
      "The spider slides exactly three spaces along the edge of the hive, no more and no fewer. It cannot turn back on the way.",
    ],
  },
  {
    id: "grasshopper",
    title: "Grasshopper",
    exercise: "grasshopper",
    pictures: [
      {
        alt: "An arrow from a white grasshopper straight across two tiles to the space behind them",
        board: { "0,0": "wG", "1,0": "wQ", "2,0": "bS", "1,-1": "bQ", "2,-1": "bA" },
        selection: { kind: "board", from: "0,0" },
        path: ["0,0", "1,0", "2,0", "3,0"],
      },
    ],
    text: [
      "The grasshopper jumps in a straight line over one or more tiles, to the first empty space behind them.",
      "It jumps, so it can also get into and out of enclosed spaces.",
    ],
  },
  {
    id: "ant",
    title: "Soldier ant",
    exercise: "ant",
    pictures: [
      {
        alt: "Dashed spaces all around the hive that a white ant can reach",
        board: { "0,0": "wA", "1,0": "wQ", "2,-1": "bQ", "2,0": "bB", "3,-1": "bS" },
        selection: { kind: "board", from: "0,0" },
      },
    ],
    text: ["The ant slides any distance along the edge of the hive."],
  },
  {
    id: "hive",
    title: "One hive",
    pictures: [
      {
        alt: "White tiles that link two parts of the hive, marked with a cross",
        board: {
          "0,0": "wA",
          "1,0": "wQ",
          "2,0": "wS",
          "3,-1": "bQ",
          "3,0": "bG",
          "0,1": "wB",
        },
        crossed: ["1,0", "2,0"],
      },
    ],
    text: [
      "The hive must always stay in one piece, even while a tile is in the air.",
      "The tiles with a cross are pinned: without them the hive would fall apart. The other white tiles can move.",
    ],
  },
  {
    id: "gap",
    title: "Narrow gaps",
    pictures: [
      {
        alt: "A ring of tiles with a narrow opening; a cross shows that the white ant cannot get in",
        board: {
          "1,0": "bQ",
          "1,-1": "bA",
          "0,-1": "wB",
          "-1,0": "wQ",
          "-1,1": "bS",
          "2,0": "wA",
        },
        selection: { kind: "board", from: "2,0" },
        crossed: ["0,0"],
      },
    ],
    text: [
      "Tiles slide, so they cannot squeeze between two tiles that almost touch. Here the ant cannot reach the space in the middle.",
      "Beetles and grasshoppers can get in from above. Between two higher stacks even a beetle is stuck.",
    ],
  },
  {
    id: "stacks",
    title: "Stacks",
    pictures: [
      {
        alt: "A white beetle on top of another tile; a box shows the number 2",
        board: { "0,0": "bA wB", "1,0": "bQ", "-1,1": "wQ", "0,1": "wS", "1,-1": "bG" },
      },
    ],
    text: [
      "The number shows how many tiles are on a space. Tap or hold a stack to see what is underneath.",
      "For placing, a stack counts as the color of its top tile. A queen under a beetle can still be surrounded.",
    ],
  },
  {
    id: "passing",
    title: "Passing",
    pictures: [
      {
        alt: "A black beetle covers the white queen, and the only other white tile is pinned",
        board: { "-1,0": "wQ bB", "0,0": "wA", "1,0": "bQ", "2,-1": "bS" },
        crossed: ["0,0"],
      },
    ],
    text: [
      "If you can neither place nor move a tile, you must pass. The app then shows a Pass button. Otherwise passing is not allowed.",
      "Here a black beetle covers White's queen, the ant is pinned, and every free space touches a black tile.",
    ],
  },
  {
    id: "board",
    title: "Reading the board",
    pictures: [
      {
        alt: "A black ant with a gray ring, a gray dot where it came from, and a selected white spider",
        board: { "0,0": "wS", "1,0": "wQ", "2,0": "bQ", "3,-1": "bG", "1,1": "bA" },
        selection: { kind: "board", from: "0,0" },
        last: { from: "4,-2", to: "1,1" },
      },
    ],
    text: [
      "Gray ring: the last tile played. Gray dot: where it came from. Thick ring: the selected tile. Dashes: where it can go.",
      "Drag with a mouse or two fingers to move the board. Scroll or pinch to zoom.",
    ],
  },
  {
    id: "mosquito",
    title: "Mosquito",
    isOptional: true,
    exercise: "mosquito",
    pictures: [
      {
        alt: "A white mosquito next to a grasshopper and a queen can jump and slide",
        board: { "0,0": "wM", "1,0": "bG", "1,-1": "wQ", "2,0": "bQ", "2,-1": "bS" },
        selection: { kind: "board", from: "0,0" },
      },
    ],
    text: [
      "The mosquito moves like any tile it touches, of either color. Here it jumps like the grasshopper or slides like the queen.",
      "On top of the hive it moves like a beetle. If it touches only a mosquito, it cannot move.",
      OPTIONAL_NOTE,
    ],
  },
  {
    id: "ladybug",
    title: "Ladybug",
    isOptional: true,
    exercise: "ladybug",
    pictures: [
      {
        alt: "An arrow from a white ladybug over two tiles and down to an empty space",
        board: { "0,0": "wL", "1,0": "wQ", "2,-1": "bQ", "2,0": "bA" },
        selection: { kind: "board", from: "0,0" },
        path: ["0,0", "1,0", "2,-1", "3,-2"],
      },
    ],
    text: [
      "The ladybug moves exactly three spaces: two across the top of the hive, then one down to an empty space.",
      "It can get into enclosed spaces.",
      OPTIONAL_NOTE,
    ],
  },
  {
    id: "pillbug",
    title: "Pillbug",
    isOptional: true,
    pictures: [
      {
        alt: "The spaces next to a white pillbug that it can slide to",
        board: { "0,0": "wP", "1,-1": "wQ", "1,0": "bA", "2,-1": "bQ" },
        selection: { kind: "board", from: "0,0" },
      },
    ],
    text: [
      "The pillbug slides one space, like the queen.",
      "Or it stays where it is and moves a tile next to it to another empty space next to it. The double arrows mark the tiles it can take. The next page shows how.",
      OPTIONAL_NOTE,
    ],
  },
  {
    id: "ability",
    title: "Pillbug ability",
    isOptional: true,
    exercise: "pillbug",
    pictures: [
      {
        alt: "A selected pillbug; double arrows mark the tiles next to it that it can take",
        caption: "1. Tap the pillbug, then a tile with a double arrow.",
        board: { "0,0": "wP", "1,-1": "wQ", "1,0": "bQ" },
        selection: { kind: "board", from: "0,0" },
      },
      {
        alt: "The black queen is selected; dashes show the empty spaces around the pillbug",
        caption: "2. Tap a dashed space to put it down.",
        board: { "0,0": "wP", "1,-1": "wQ", "1,0": "bQ" },
        selection: { kind: "taken", by: "0,0", from: "1,0" },
      },
    ],
    text: [
      "It can take tiles of either color, but not from a stack, not the last tile played and none that holds the hive together.",
      "The tile it moved rests for the next turn. A mosquito next to a pillbug can do the same.",
    ],
  },
];
