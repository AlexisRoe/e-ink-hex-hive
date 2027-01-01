# User interface

What the app shows and how it reacts. Reasons are in the ADRs on [repaint](../decisions/0008-minimal-repaint.md), [gestures](../decisions/0009-board-gestures.md) and [layout](../decisions/0010-layout-and-menu.md).

## Screen

| Region | Content |
| --- | --- |
| Black's panel (top) | Tray, status line and tools; upside down when the players sit face to face |
| Board | The hive, always fitted into view, on an optional pattern |
| White's panel (bottom) | Status line, tools and tray |

The panel of the player on turn has a black status line. Each tray place shows the insect, its name and the number of tiles left. Places that cannot be used now have a grey frame. The tray has five places, and one more for each expansion tile of the game. With more than five, phones show two rows.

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
| End | You win! / You lose. / Draw. with the reason |

Once a queen is placed, the line also shows how many spaces around her are filled (`Queen 3/6`).

## Marks

| Mark | Meaning |
| --- | --- |
| Grey ring | Last tile played |
| Grey dot | Where it came from |
| Thick ring | Selected tile |
| Double arrow in a circle | The selected pillbug can take this tile |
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
| Optional insects | mosquito, ladybug, pillbug, each on or off | all off |

Optional insects apply from the next game. A game without any move takes them over at once.
