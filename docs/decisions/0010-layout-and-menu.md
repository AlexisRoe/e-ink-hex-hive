# 0010. Prototype layout with the backgammon menu

Date: 2027-01-01 · Status: accepted

## Context
The prototype puts New and Rules next to the board. The game also needs history, settings and resigning, as in e-ink-backgammon.

## Decision
- The layout follows the prototype: Black's tray on top, turned to the other player, the board with shared buttons, White's tray below.
- **New** and **Rules** moved into a **Menu**, which has the structure of e-ink-backgammon: New game, History, Settings, Rules, Resign. Undo, zoom, Center and Refresh stay next to the board.
- Face to face is the default seating; side by side can be chosen.
- The installed app follows the device orientation (`orientation: any`), because the trays fit portrait and landscape. Phones and low screens get a compact layout.
- Undo is free and unlimited, as in the prototype: both players sit at the same table.

## Consequences
Starting a new game takes one tap more than in the prototype, but it can no longer be hit by accident.
