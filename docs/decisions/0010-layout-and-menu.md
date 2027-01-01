# 0010. Prototype layout with the backgammon menu

Date: 2027-01-01 · Status: accepted

## Context
The prototype puts New and Rules next to the board. The game also needs history, settings and resigning, as in e-ink-backgammon.

## Decision
- The layout follows the prototype: Black's tray on top, turned to the other player, the board, White's tray below.
- **New** and **Rules** moved into a **Menu**, which has the structure of e-ink-backgammon: New game, History, Settings, Rules, Resign. Rules later became How to play ([0020](0020-guide-and-tutorial.md)).
- **Undo, zoom, center, refresh and menu are icons in both panels** instead of a shared column next to the board. Each player reaches them the right way up, the menu faces whoever opened it, and the board gets the full width. Phones show them in a row of their own.
- Face to face is the default seating; side by side can be chosen.
- Phones and low screens get a compact layout. The app is always shown in landscape ([0022](0022-always-landscape.md)); at first it followed the device.
- Undo is free and unlimited, as in the prototype: both players sit at the same table.

## Consequences
Starting a new game takes one tap more than in the prototype, but it can no longer be hit by accident.
