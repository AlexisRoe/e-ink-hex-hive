# 0014. Optional board backgrounds

Date: 2027-01-01 · Status: accepted

## Context
The plain board looks empty at the start of a game. A pattern gives it character, but must not distract from the tiles or cost e-ink refreshes. How faint a grey looks depends on the display, because e-ink dithers light greys.

## Decision
- Players choose between plain, honeycomb, dots, meadow and waves in the settings. Honeycomb is the default: it fits the game and shows where tiles can lie.
- Patterns are thin lines or dots in one very light grey (`--pattern`) and never filled areas.
- A blank margin around every tile keeps the pattern off the hive.
- The pattern belongs to the board: honeycomb and dots lie exactly on the spaces and move with the view. It is one SVG pattern that repaints only when the view changes, not on a move.

## Consequences
No image files and no effect on offline use. A new pattern is one more drawing in `board-background.component.tsx`.
