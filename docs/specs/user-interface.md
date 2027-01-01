# User interface

What the app shows and how it reacts. Reasons are in the ADRs on [repaint](../decisions/0008-minimal-repaint.md), [gestures](../decisions/0009-board-gestures.md) and [layout](../decisions/0010-layout-and-menu.md).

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
| End | You win! / You lose. / Draw. with the reason |

Once a queen is placed, the line also shows how many spaces around her are filled (`Queen 3/6`).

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
| Theme | light, dark | light |
| Board background | plain, honeycomb, dots, meadow, waves | honeycomb |
| Automatic refresh | off, every 5, 10 or 20 turns | off |
