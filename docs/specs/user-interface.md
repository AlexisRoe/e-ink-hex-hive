# User interface

What the app shows and how it reacts. Reasons are in the ADRs on [repaint](../decisions/0008-minimal-repaint.md), [gestures](../decisions/0009-board-gestures.md), [layout](../decisions/0010-layout-and-menu.md) and [chess clock](../decisions/0017-chess-clock.md).

## Screen

| Region | Content |
| --- | --- |
| Black's panel (top) | Tray, status line and tools; upside down when the players sit face to face |
| Board | The hive, always fitted into view, on an optional pattern |
| White's panel (bottom) | Status line, tools and tray |

The panel of the player on turn has a black status line. Each tray place shows the insect, its name and the number of tiles left. Places that cannot be used now have a grey frame.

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

## Status line

| Situation | Text |
| --- | --- |
| On turn, queen not placed | Pick a tile to place |
| On turn | Place or move a tile |
| Fourth turn without a queen | You must place your queen now |
| Tile selected | Tap a dashed space to place it / to move there |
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
| Number in a box, inner line | Height of a stack |

## Dialogs

Menu (New game, History, Settings, Rules, resign), confirmation before abandoning a game, result, history with wins per colour, settings, rules. Face to face, the menu faces the player who opened it, the result faces the winner. Every dialog stays that way and has a button that turns it to the other player.

| Setting | Values | Default |
| --- | --- | --- |
| Player names | up to 16 characters | White, Black |
| Seating | face to face, side by side | face to face |
| Chess clock | off, 10, 20, 30 or 60 minutes per player | off |
| Theme | light, dark | light |
| Board background | plain, honeycomb, dots, meadow, waves | honeycomb |
| Automatic refresh | off, every 5, 10 or 20 turns | off |
