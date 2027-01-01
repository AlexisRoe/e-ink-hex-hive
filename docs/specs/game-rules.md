# Game rules

The base game and the three optional [expansion tiles](#expansion-tiles), as implemented in [`src/engine/`](../../src/engine). Based on the prototype document; decisions are in ADRs [0006](../decisions/0006-pure-rules-engine.md) and [0016](../decisions/0016-expansion-tiles.md).

Hive has no board and no luck. Players take turns placing and moving hexagonal insect tiles. You win by filling all six spaces around the opposing queen bee.

## Tiles

Each player has 11 tiles in the base game.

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

## Expansion tiles

Mosquito, ladybug and pillbug can each be switched on in the settings; all are off by default. Each adds one tile per player. The choice is fixed when a game starts and is stored with it. All rules above apply to them too.

| Tile | Code | Movement |
|---|---|---|
| Mosquito | `M` | Moves like any tile it touches at that moment |
| Ladybug | `L` | Walks two spaces on top of the hive, then one down |
| Pillbug | `P` | Slides one space, or moves a tile next to it |

### Ladybug

Exactly three steps: two on top of other tiles, the last one down to an empty space. It never ends on top or where it started. Every step obeys the gap rule for beetles.

### Mosquito

1. On the ground it chooses between the movements of all tiles it touches, of either color. In a stack only the top tile counts.
2. Next to a beetle it can climb. Next to a pillbug it can also use the ability.
3. Touching only mosquitoes, it cannot move.
4. On top of the hive it moves only like a beetle, whatever it touches.

### Pillbug ability

Instead of moving, a pillbug takes a tile next to it, of either color, and puts it down on another empty space next to the pillbug. Neither the pillbug nor the mosquito using the ability moves.

1. The player's own queen must be in play.
2. A covered pillbug has no ability, and neither has a mosquito on top of the hive.
3. A tile in a stack cannot be taken, not even the top one.
4. The hive must stay connected while the tile is lifted.
5. The gap rule applies on the way up and on the way down: two stacks of two or more tiles on both sides block the step.
6. The last tile played cannot be taken, whether the opponent placed it, moved it, or moved it with an ability.
7. A tile moved by an ability rests during the next turn: it cannot move, be taken or use an ability.

Where the rules leave room, the app decides as follows:

- A pinned pillbug keeps its ability, because it stays in place.
- A mosquito can copy a pillbug that rests. Only the mosquito itself must not rest.
- After a pass no tile rests.

A move by ability uses the normal move format. If a tile could reach the same space by itself and by an ability, both are the same move: in either case it is the last tile played and rests for one turn. So nothing else has to be stored.

## Coordinates and moves

Spaces use axial coordinates written as `"q,r"`. The six neighbours of a space, in order, are `(+1,0) (+1,-1) (0,-1) (-1,0) (-1,+1) (0,+1)`. Consecutive entries border each other.

| Move | Format |
|---|---|
| Place | `["p", type, to]` |
| Move, also by ability | `["m", from, to]` |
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

### Expansion scenarios

From [`expansion-scenarios.json`](../../src/engine/expansion-scenarios.json), all with White to move.

| ID | Area | Scenario | Position | Check | Expected |
|---|---|---|---|---|---|
| L1 | Ladybug | Two steps on top, then one down | wL@(-1,0) wQ@(0,0) bQ@(1,0) | moves from (-1,0) | (2,0) (2,-1) (1,-1) (0,1) (1,1) |
| L2 | Ladybug | Never ends at its start | wL@(0,0) wQ@(1,0) bQ@(0,1) | moves from (0,0) | (1,1) (-1,1) (-1,2) (0,2) (2,0) (2,-1) (1,-1) |
| L3 | Ladybug | Can drop into an enclosed space | bQ@(1,0) bA@(1,-1) bA@(0,-1) bA@(-1,0) bA@(-1,1) wL@(2,0) | moves from (2,0) | includes (0,0) |
| L4 | Ladybug | Two taller stacks block the step between them | wL@(-2,0) wQ@(-1,0) bQ@(0,0) bA+bB@(1,-1) bA+wB@(0,1) | moves from (-2,0) | (0,-1) (-1,1) |
| L5 | Ladybug | Cannot move without a second tile to walk on | wL@(-1,0) bQ+wB@(0,0) | moves from (-1,0) | none |
| M1 | Mosquito | Moves like a queen next to a queen | wM@(-1,0) wQ@(0,0) bQ@(1,0) | moves from (-1,0) | (0,-1) (-1,1) |
| M2 | Mosquito | Copies an enemy tile | wQ@(-1,0) bQ@(0,0) bA@(1,0) wM@(2,0) | moves from (2,0) | (-2,0) (-2,1) (-1,1) (0,1) (1,1) (-1,-1) (0,-1) (1,-1) (2,-1) |
| M3 | Mosquito | Cannot move when it touches only a mosquito | wQ@(-1,0) bQ@(0,0) bM@(1,0) wM@(2,0) | moves from (2,0) | none |
| M4 | Mosquito | Can choose between all tiles it touches | wM@(0,0) bQ@(1,0) wG@(0,1) wQ@(1,1) | moves from (0,0) | (1,-1) (-1,1) (2,0) (0,2) |
| M5 | Mosquito | Climbs next to a beetle | wM@(-1,0) bB@(0,0) bQ@(1,0) wQ@(2,0) | moves from (-1,0) | (0,0) (0,-1) (-1,1) |
| M6 | Mosquito | On top of the hive it moves only like a beetle | wA+wM@(0,0) bQ@(1,0) wQ@(-1,0) bG@(0,1) | moves from (0,0) | (1,0) (1,-1) (0,-1) (-1,0) (-1,1) (0,1) |
| M7 | Mosquito | Copies only the top tile of a stack | wM@(-1,0) bA+wB@(0,0) bQ@(1,0) wQ@(2,0) | moves from (-1,0) | (0,0) (0,-1) (-1,1) |
| M8 | Mosquito | Walks over the hive next to a ladybug | wM@(-1,0) bL@(0,0) bQ@(1,0) wQ@(1,1) | moves from (-1,0) | (2,0) (2,-1) (1,-1) (0,1) |
| M9 | Mosquito | Moves one space next to a pillbug | wM@(-1,0) bP@(0,0) bQ@(1,0) wQ@(2,0) | moves from (-1,0) | (0,-1) (-1,1) |
| K1 | Pillbug | Moves exactly one space | wP@(-1,0) wQ@(0,0) bQ@(1,0) | moves from (-1,0) | (0,-1) (-1,1) |
| T1 | Pillbug ability | Takes own and enemy tiles, even while it is pinned itself | wQ@(-1,0) wP@(0,0) bQ@(1,0) | tiles (0,0) can take | (-1,0) (1,0) |
| T2 | Pillbug ability | Puts the tile down on any other empty space around it | wQ@(-1,0) wP@(0,0) bQ@(1,0) | spaces for (1,0), taken by (0,0) | (1,-1) (0,-1) (-1,1) (0,1) |
| T3 | Pillbug ability | Not the tile that was played last, moved or placed | wQ@(-1,0) wP@(0,0) bQ@(1,0) | tiles (0,0) can take, last tile played at (1,0) | (-1,0) |
| T4 | Pillbug ability | The reason for the tile that was played last | wQ@(-1,0) wP@(0,0) bQ@(1,0) | why (0,0) cannot take (1,0), last tile played at (1,0) | `resting` |
| T5 | Pillbug ability | Not a tile of a stack | wQ@(-1,0) wP@(0,0) bQ+bB@(1,0) | why (0,0) cannot take (1,0) | `stacked` |
| T6 | Pillbug ability | Not a tile that holds the hive together | wQ@(-1,0) wP@(0,0) bA@(1,0) bQ@(2,0) | why (0,0) cannot take (1,0) | `pinned` |
| T7 | Pillbug ability | Not up through the gap between two stacks | wP@(0,0) bQ@(1,0) bA+bB@(1,-1) wQ+wB@(0,1) | why (0,0) cannot take (1,0) | `gap` |
| T8 | Pillbug ability | Not down through the gap between two stacks | wP@(0,0) bQ@(-1,0) bA+bB@(1,-1) wQ+wB@(0,1) | spaces for (-1,0), taken by (0,0) | (0,-1) (-1,1) |
| T9 | Pillbug ability | Needs another empty space | bQ@(1,0) bA@(1,-1) bA@(0,-1) bA@(-1,0) bA@(-1,1) wQ@(0,1) wP@(0,0) | why (0,0) cannot take (1,0) | `noSpace` |
| T10 | Pillbug ability | A covered pillbug has no ability | wQ@(-1,0) wP+wB@(0,0) bQ@(1,0) | tiles (0,0) can take | none |
| T11 | Pillbug ability | Needs the own queen in play | wA@(-1,0) wP@(0,0) bQ@(1,0) | tiles (0,0) can take | none |
| T12 | Pillbug ability | A pillbug moved last turn cannot use it | wQ@(-1,0) wP@(0,0) bQ@(1,0) | tiles (0,0) can take, last tile played at (0,0) | none |
| T13 | Pillbug ability | A tile moved by it rests for the next turn | wA@(-1,0) wQ@(0,0) bP@(1,0) bQ@(2,0) | block reason at (-1,0), last tile played at (-1,0) | `resting` |
| T14 | Pillbug ability | An enemy pillbug is of no use | bQ@(-1,0) bP@(0,0) wQ@(1,0) | tiles (0,0) can take | none |
| T15 | Pillbug ability | A mosquito next to a pillbug has it too | wQ@(-1,0) wM@(0,0) bP@(1,0) bQ@(2,0) | tiles (0,0) can take | (-1,0) |
| T16 | Pillbug ability | A mosquito can copy a pillbug that rests | wQ@(-1,0) wM@(0,0) bP@(1,0) bQ@(2,0) | tiles (0,0) can take, last tile played at (1,0) | (-1,0) |
| T17 | Pillbug ability | A mosquito on top of the hive has no ability | wQ@(-1,0) wA+wM@(0,0) bP@(1,0) bQ@(2,0) | tiles (0,0) can take | none |
| T18 | Pillbug ability | A mosquito cannot copy a covered pillbug | wQ@(-1,0) wM@(0,0) bP+bB@(1,0) bQ@(2,0) | tiles (0,0) can take | none |
| T19 | Pillbug ability | An enemy tile moves only through the ability | wQ@(-1,0) wP@(0,0) bQ@(1,0) | move (1,0) to (0,1) is legal | yes |
| T20 | Pillbug ability | Without a pillbug the enemy tile stays | wQ@(-1,0) wA@(0,0) bQ@(1,0) | move (1,0) to (0,1) is legal | no |
| T21 | Pillbug ability | No passing while the ability can be used | bA@(-2,0) wP@(-1,0) wQ@(0,0) bQ@(1,0) | pass allowed | no |
| T22 | Pillbug ability | Passing when there is nothing it can take | bA@(-2,0) wP@(-1,0) wQ@(0,0) bQ@(1,0) | pass allowed, last tile played at (-2,0) | yes |

## Broader checks

| ID | Scenario | Expected |
|---|---|---|
| N1 | Count every move sequence from the opening, with the queen barred on each player's first turn | 4, 96, 1,440, 21,600 and 516,240 sequences at depths 1 to 5 |
| N2 | Apply every legal move over a sample game | The original state never changes |
| N3 | Play 150 random games of up to 200 turns | One connected hive, 22 tiles in total, only beetles above ground, queens placed on time |
| N4 | Count every move sequence with each combination of expansion tiles | The published counts to depth 5; to depth 4 for mosquito + pillbug, ladybug + pillbug and all three |
| N5 | Play 150 random games with all expansion tiles | As N3, with 28 tiles and only beetles and mosquitoes above ground |

The N1 values match those published for the [Mzinga Hive engine](https://github.com/jonthysell/Mzinga/wiki/Perft). Its author marks depths 4 and above as not independently verified. Depth 6 also matches at 12,219,480, but it is left out of the test because it is slower.

For N4, depth 5 was also compared once for the three combinations the test cuts short, and depth 6 for mosquito, ladybug and pillbug alone and for all three together. All of them match.
