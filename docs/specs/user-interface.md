# User interface

What the app shows and how it reacts. Reasons are in the ADRs on [repaint](../decisions/0008-minimal-repaint.md), [gestures](../decisions/0009-board-gestures.md), [layout](../decisions/0010-layout-and-menu.md), [chess clock](../decisions/0017-chess-clock.md), [replay, export and import](../decisions/0019-replay-export-import.md), [guide and tutorial](../decisions/0020-guide-and-tutorial.md) and [landscape](../decisions/0022-always-landscape.md).

## Screen

| Region | Content |
| --- | --- |
| Black's panel (top) | Tray, status line and tools; upside down when the players sit face to face |
| Board | The hive, always fitted into view, on an optional pattern |
| White's panel (bottom) | Status line, tools and tray |

The panel of the player on turn has a black status line. Each tray place shows the insect, its name and the number of tiles left. Places that cannot be used now have a grey frame. The tray has five places, and one more for each expansion tile of the game. With more than five, narrow windows show two rows.

On touch devices the app is always shown in landscape. Held upright, the whole app is drawn turned to the right, with dialogs and taps. Only a narrow window on a computer without a touch screen shows the trays and the board in an upright layout.

Tools, as icons in both panels and usable by both players at any time: undo, zoom out, zoom in, center, refresh, menu. Unavailable ones are light grey.

## Taking a turn

| Tap | Result |
| --- | --- |
| Tile in the tray | Selects it and outlines every legal space with dashes. A second tap puts it back. |
| Own tile on the board | Selects it and outlines every space it can move to. A second tap deselects it. |
| Dashed space | Places or moves the tile; the turn passes at once. |
| Tile that cannot move | The status line says why: pinned, queen not placed yet, or no space. |
| Stack | Lists its tiles, top first; also when held for half a second. |
| Anything else | Clears the selection. |

### Pillbug

A pillbug, or a mosquito next to one, can also move its neighbors (see [the rules](game-rules.md#pillbug-ability)).

| Tap | Result |
| --- | --- |
| Own pillbug | Outlines its own moves as usual and marks every tile it can take with a double arrow. |
| Tile with a double arrow | Takes it: the tile is selected and the spaces where it can be put down are outlined. |
| Dashed space | Puts the tile down there; the turn passes. |
| Taken tile or the pillbug | Puts the tile back; the pillbug is selected again. |
| Enemy tile next to the pillbug without a double arrow | The status line says why it cannot be taken; the pillbug stays selected. |

An enemy tile can only be selected this way. An own tile with a double arrow is taken; to move it by itself, deselect the pillbug first.

A mosquito may be able both to climb onto a neighbor and to take it. Such a tile has a dashed outline and a double arrow. The first tap takes it, which can still be undone by tapping the mosquito. A second tap on the same tile climbs onto it.

## Status line

| Situation | Text |
| --- | --- |
| On turn, queen not placed | Pick a tile to place |
| On turn | Place or move a tile |
| Fourth turn without a queen | You must place your queen now |
| Tile selected | Tap a dashed space to place it / to move there |
| Pillbug selected | Tap a space, or arrows to take a tile / Tap arrows to take a tile |
| Tile taken | Tap a dashed space to put it down / Tap a space, or the tile again to climb |
| Tile rests | Just moved by a pillbug: it rests now |
| Tile cannot be taken | In a stack, just played, would split the hive, gap too narrow, or no space |
| No legal move | You have no legal move, with a **Pass** button |
| Waiting | *Name* is playing |
| End | You win! / You lose. / Draw. with the reason (queen surrounded, resigned, out of time) |

Once a queen is placed, the line also shows how many spaces around her are filled (`Queen 3/6`). In a game with a chess clock the time left stands below it. On small screens a long player name is cut so that the message fits.

## Chess clock

Off by default. The setting applies from the next game on; a game without a move counts as the next game.

- Every player has the same time for the whole game. The clock of the player on turn runs, starting after White's first move, until the game is over.
- It stands still while a dialog is open and while the app is hidden or closed, and goes on afterwards.
- The time left is shown in started minutes (`12 min`), in the last minute in steps of ten seconds (`50 s`). Nothing else on the screen changes.
- A player whose time is up loses. The history shows the game as won on time, under **Show all games**.
- Undo takes back the move, but gives no time back: the thinking time up to the undo counts for the player who was on turn.
- Undoing a loss on time takes back no move. The player is on turn again with one minute left.

## Marks

| Mark | Meaning |
| --- | --- |
| Grey ring | Last tile played |
| Grey dot | Where it came from |
| Thick ring | Selected tile |
| Double arrow in a circle | The selected pillbug can take this tile |
| Number in a box, inner line | Height of a stack |

## Dialogs

Menu (New game, History, Settings, How to play, Export / import, resign), confirmation before abandoning a game, result, history with wins per colour, settings, [how to play](#how-to-play). Face to face, the menu faces the player who opened it, the result faces the winner. Every dialog stays that way and has a button that turns it to the other player.

| Setting | Values | Default |
| --- | --- | --- |
| Player names | up to 16 characters | White, Black |
| Seating | face to face, side by side | face to face |
| Chess clock | off, 10, 20, 30 or 60 minutes per player | off |
| Theme | light, dark | light |
| Board background | plain, honeycomb, dots, meadow, waves | honeycomb |
| Automatic refresh | off, every 5, 10 or 20 turns | off |
| Optional insects | mosquito, ladybug, pillbug, each on or off | all off |

Optional insects apply from the next game. A game without any move takes them over at once.

## Replay

The history has a **Replay** button for every game whose moves are [known](data-and-offline.md#moves-in-the-history); the result of a game has one too. **Show all games** stays as chosen until the app is closed. In narrow windows the history leaves out the rounds, so the button fits beside long names.

- The replay covers the game screen and starts before the first turn. The running game stays as it is and its chess clock stands still. Closing returns to the dialog the replay was started from.
- Both panels show the word **Replay**, the counter (`12 / 35` turns) and the same controls: first, back, forward, last and **Close**. Face to face, Black's are upside down, so both players can use them. After the last turn the result is added.
- The trays show the tiles left at that point and cannot be used. No panel is highlighted.
- Last-move marks and stack contents work as in the game.
- The view shows every space the game ever used and never moves, so a step changes only the tiles, marks and numbers it concerns. There is no zoom and no autoplay.
- On a keyboard: arrow left and right, Home, End, and Escape to close.

## Export and import

**Export / import** in the menu opens a dialog with **Export** (download), **Share export** (only where the device can share files) and **Import**. After a file is chosen, a summary lists its parts, each with a checkbox and a line that says what it does here, for example "Adds 3 new games." **Import** takes over the selected parts, **Cancel** goes back. Results and errors appear as a line in the dialog. Content and checks are described in [data and offline use](data-and-offline.md#export-and-import).

## How to play

Opened from the menu, never by itself. It faces the player who opened it and can be turned like every dialog. The running game and the history stay as they are, and a chess clock stands still.

### Guide

Pages turned with **Back** and **Next**: the goal, placing, the queen by turn four, one page per insect, one hive, narrow gaps, stacks, passing and the marks on the board. The pages about the optional insects come last and are marked as optional. **Contents** lists all pages. Every page has the same height, so the buttons do not move.

Each page has one picture, or two for the pillbug's ability: a small board with White to move that cannot be played on. It uses the marks of the game, plus two of its own:

| Mark | Meaning |
| --- | --- |
| Cross | The selected tile cannot go to this space; on a tile: the tile is pinned |
| Arrow | One way the selected tile can take |

### Tutorial

Ten exercises: placing a tile, one per insect of the base game, winning by surrounding the queen, and the three optional insects, marked as optional. **Start the tutorial** begins with the first one. **Try it** on a page opens the exercise that fits it.

Each exercise is one turn for White on a small board, with the same taps as in the game.

| Tap | Result |
| --- | --- |
| Right tile | Selects it, as in the game. |
| Other tile, or a space while nothing is selected | One sentence says which tile to use, or why this one cannot move. |
| Space the selected tile cannot reach | One sentence says why. The tile stays selected, unlike in the game. |
| Legal space that does not solve the exercise | One sentence says what is missing. Nothing moves. |
| Right space | The tile moves, one sentence confirms it and **Skip** becomes **Next**. |

**Back to guide** returns to the page the exercise was opened from, **Close** to the game. Nothing about the tutorial is stored.
