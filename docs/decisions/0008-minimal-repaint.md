# 0008. Minimal repaint for e-ink

Date: 2027-01-01 · Status: accepted

## Context
On e-ink every changed DOM node becomes a screen region that refreshes and may flash.

## Decision
- Tiles and player panels are memoised by content, so a move repaints only the tiles it concerns.
- The view is stable: it shows the hive with one space around it, which holds every possible target. It changes only when the hive grows out of it, not when a tile is selected. After panning or zooming by hand it stays put until **Center**, a resize or a new game.
- Panels and buttons have fixed sizes; the regions use CSS containment. No transitions, no animation, no scrolling board.
- **Refresh** flashes the screen black and white to clear ghost images. It can run automatically every 5, 10 or 20 turns; it is off by default because flashing without being asked is disturbing.
- `src/app/app.test.tsx` records DOM changes and guards these rules.

## Consequences
New board elements must not change the DOM without a visible reason.
