# Game rules

The base game without expansion tiles, as implemented in [`src/engine/`](../../src/engine). Based on the prototype document; decisions are in [ADR 0006](../decisions/0006-pure-rules-engine.md).

Hive has no board and no luck. Players take turns placing and moving hexagonal insect tiles. You win by filling all six spaces around the opposing queen bee.

## Tiles

Each player has 11 tiles.

| Tile | Code | Count | Movement |
|---|---|---|---|
| Queen bee | `Q` | 1 | Slides one space |
| Beetle | `B` | 2 | Moves one space and can climb onto other tiles |
| Spider | `S` | 2 | Slides exactly three spaces without revisiting one |
| Grasshopper | `G` | 3 | Jumps in a straight line over one or more tiles to the first gap |
| Soldier ant | `A` | 3 | Slides any distance around the edge |

## Rules

White goes first. On each turn a player places one tile or moves one tile.

### Placing

1. The first tile starts the hive. The second tile, Black's first, must touch it.
2. After that, a new tile must touch at least one tile of its own color and no enemy tile.
3. A stack counts as the color of its top tile.
4. The queen must be placed by that player's fourth turn. If she is still in reserve on turn four, she is the only tile that can be placed.

The queen may be placed on the first turn. Some tournament rules forbid this, but the engine does not.

### Moving

1. A player cannot move any tile until their own queen is on the board.
2. **One hive:** the hive must stay connected, even while a tile is lifted. A tile whose removal would split it is pinned. A beetle on top of a stack is never pinned.
3. **Sliding:** queens, spiders, ants and ground-level beetles must slide. For each step, look at the two spaces that border both the start and the destination:
   - If both are filled, the gap is too narrow.
   - If neither is filled, the tile would lose contact with the hive. This is also illegal.
   - If exactly one is filled, the step is legal.
4. **Beetles at height:** a step is blocked when both bordering stacks are taller than the higher of the beetle's start and destination. Heights are measured without the moving beetle.
5. Grasshoppers jump, so the sliding rule does not apply to them.
6. A covered tile cannot move. Tap a stack to see its contents.

### Passing and ending

- A player with no legal placement or move must pass. Passing is not allowed otherwise.
- A player loses when all six spaces around their queen are filled, by tiles of either color.
- If one move surrounds both queens, the game is a draw.
- A queen underneath a beetle can still be surrounded.

There is no draw by repetition. Two players who keep repeating moves must agree to stop.

Players can also resign at any time after the first move.

## Coordinates and moves

Spaces use axial coordinates written as `"q,r"`. The six neighbours of a space, in order, are `(+1,0) (+1,-1) (0,-1) (-1,0) (-1,+1) (0,+1)`. Consecutive entries border each other.

| Move | Format |
|---|---|
| Place | `["p", type, to]` |
| Move | `["m", from, to]` |
| Pass | `["x"]` |

## Rule scenarios

In the table, `w` and `b` are White and Black, and `wQ+bB@(0,0)` means a black beetle on top of a white queen. Reserves and turn numbers are in [`scenarios.json`](../../src/engine/scenarios.json). These positions isolate one rule each, so some use more ants than a real game has.

| ID | Area | Scenario | Position | Check | Expected |
|---|---|---|---|---|---|
| P1 | Placement | Very first tile goes on the origin | empty | drops A as White | (0,0) |
| P2 | Placement | Second tile must touch the first; enemy contact is allowed this once | wG@(0,0) | drops A as Black | (1,0) (1,-1) (0,-1) (-1,0) (-1,1) (0,1) |
| P3 | Placement | From turn 2, touch a friend and no enemy | wG@(0,0) bG@(1,0) | drops A as White | (0,-1) (-1,0) (-1,1) |
| P4 | Placement | Turn 4 without a queen: other tiles are refused | wS@(-2,0) wS@(-1,0) wG@(0,0) bG@(1,0) bQ@(2,0) bA@(3,0) | drops A as White | none |
| P5 | Placement | Turn 4 without a queen: the queen can be placed | wS@(-2,0) wS@(-1,0) wG@(0,0) bG@(1,0) bQ@(2,0) bA@(3,0) | drops Q as White | (-3,0) (-3,1) (-2,-1) (-2,1) (-1,-1) (-1,1) (0,-1) |
| P6 | Placement | A stack counts as the color of its top tile (covered side) | wQ+bB@(0,0) bQ@(1,0) | drops A as White | none |
| P7 | Placement | A stack counts as the color of its top tile (covering side) | wQ+bB@(0,0) bQ@(1,0) | drops A as Black | (-1,0) (-1,1) (0,-1) (0,1) (1,-1) (1,1) (2,-1) (2,0) |
| P8 | Placement | Nothing to place when that reserve is empty | wA@(-1,0) wQ@(0,0) bQ@(1,0) | drops A as White | none |
| H1 | One hive | No moving before your queen is placed | wA@(0,0) bQ@(1,0) | block reason at (0,0) as White | `queen` |
| H2 | One hive | Middle of a line is pinned | wA@(-1,0) wQ@(0,0) bQ@(1,0) | block reason at (0,0) as White | `pinned` |
| H3 | One hive | No tile in a closed ring is pinned | bQ@(1,0) bA@(1,-1) bA@(0,-1) wA@(-1,0) bA@(-1,1) bA@(0,1) | block reason at (-1,0) as White | free to move |
| H4 | One hive | Beetle on top of a pinned tile is free | wQ@(-1,0) wA+wB@(0,0) bQ@(1,0) | block reason at (0,0) as White | free to move |
| H5 | One hive | A tile cannot move while an enemy beetle covers it | wA+bB@(0,0) bQ@(1,0) wQ@(-1,0) | block reason at (0,0) as White | `enemy` |
| F1 | Sliding | Queen cannot slide out of a one-space gap | bQ@(1,0) bA@(1,-1) bA@(0,-1) bA@(-1,0) bA@(-1,1) wQ@(0,0) | moves from (0,0) as White | none |
| F2 | Sliding | Slide that would leave the hive midway is refused (0,-1) | wQ@(0,0) bA@(1,0) bQ@(2,-1) bA@(2,-2) bA@(1,-2) | moves from (0,0) as White | (1,-1) (0,1) |
| F3 | Sliding | Ant cannot enter an enclosed space | bQ@(1,0) bA@(1,-1) bA@(0,-1) bA@(-1,0) bA@(-1,1) wA@(2,0) | moves from (2,0) as White | excludes (0,0) |
| Q1 | Queen bee | Moves exactly one space | wQ@(0,0) bQ@(1,0) bA@(2,0) | moves from (0,0) as White | (1,-1) (0,1) |
| S1 | Spider | Exactly three spaces, either way round | wS@(-1,0) wQ@(0,0) bQ@(1,0) | moves from (-1,0) as White | (1,1) (2,-1) |
| G1 | Grasshopper | Jumps a line and lands in the first gap | wG@(-1,0) wQ@(0,0) bQ@(1,0) bA@(2,-1) bA@(3,-1) bA@(3,0) | moves from (-1,0) as White | (2,0) |
| G2 | Grasshopper | Can jump into an enclosed space | bQ@(1,0) bA@(1,-1) bA@(0,-1) bA@(-1,0) bA@(-1,1) wG@(2,0) | moves from (2,0) as White | includes (0,0) |
| G3 | Grasshopper | Can jump out of a gap that traps a sliding tile | bQ@(1,0) bA@(1,-1) bA@(0,-1) bA@(-1,0) bA@(-1,1) wG@(0,0) | moves from (0,0) as White | (2,0) (2,-2) (0,-2) (-2,0) (-2,2) |
| A1 | Soldier ant | Reaches every space on the open edge | wA@(-1,0) wQ@(0,0) bQ@(1,0) | moves from (-1,0) as White | (0,-1) (1,-1) (2,-1) (2,0) (1,1) (0,1) (-1,1) |
| B1 | Beetle | Climbs onto a neighbor or slides at ground level | wB@(-1,0) wQ@(0,0) bQ@(1,0) | moves from (-1,0) as White | (0,0) (0,-1) (-1,1) |
| B2 | Beetle | Ground-level gap rule applies to beetles | bQ@(1,0) bA@(1,-1) bA@(0,-1) bA@(-1,0) bA@(-1,1) wB@(0,0) | moves from (0,0) as White | (1,0) (1,-1) (0,-1) (-1,0) (-1,1) |
| B3 | Beetle | Two taller stacks block the climb between them | wB@(0,0) bA+bB@(1,-1) bA+wB@(0,1) bQ@(1,0) | moves from (0,0) as White | excludes (1,0) |
| B4 | Beetle | Can drop from a stack into an enclosed space | bQ+wB@(1,0) bA@(1,-1) bA@(0,-1) bA@(-1,0) bA@(-1,1) bA@(0,1) | moves from (1,0) as White | includes (0,0) |
| E1 | Game end | Five neighbors filled: play continues | bA@(1,0) bA@(1,-1) bA@(0,-1) bA@(-1,0) bA@(-1,1) wQ@(0,0) bQ@(3,0) bA@(2,0) | result | game continues |
| E2 | Game end | Six filled by either color: that queen loses | wA@(1,0) bA@(1,-1) bA@(0,-1) bA@(-1,0) bA@(-1,1) bA@(0,1) wQ@(0,0) bQ@(3,0) bA@(2,0) | result | Black wins |
| E3 | Game end | Both queens surrounded at once is a draw | bQ@(1,0) bA@(1,-1) bA@(0,-1) bA@(-1,0) bA@(-1,1) bA@(0,1) bA@(2,0) bA@(2,-1) wQ@(0,0) bA@(1,1) | result | draw |
| E4 | Game end | A queen under a beetle can still be surrounded | bA@(1,0) bA@(1,-1) bA@(0,-1) bA@(-1,0) bA@(-1,1) bA@(0,1) wQ+bB@(0,0) bQ@(3,0) bA@(2,0) | result | Black wins |
| X1 | Passing | With no legal move, passing is the only option | bA@(-1,0) wQ@(0,0) bQ@(1,0) | pass allowed | yes |
| X2 | Passing | Passing is refused when any move exists | wA@(-1,0) wQ@(0,0) bQ@(1,0) | pass allowed | no |

## Broader checks

| ID | Scenario | Expected |
|---|---|---|
| N1 | Count every move sequence from the opening, with the queen barred on each player's first turn | 4, 96, 1,440, 21,600 and 516,240 sequences at depths 1 to 5 |
| N2 | Apply every legal move over a sample game | The original state never changes |
| N3 | Play 150 random games of up to 200 turns | One connected hive, 22 tiles in total, only beetles above ground, queens placed on time |

The N1 values match those published for the [Mzinga Hive engine](https://github.com/jonthysell/Mzinga/wiki/Perft). Its author marks depths 4 and above as not independently verified. Depth 6 also matches at 12,219,480, but it is left out of the test because it is slower.
