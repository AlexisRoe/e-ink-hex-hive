# 0020. Illustrated guide and tutorial

Date: 2027-01-01 · Status: accepted

## Context
The rules dialog was one long scrolling text. Scrolling is slow on e-ink, and how an insect moves is easier to see than to read. New players also want to try a move without starting a game.

## Decision
- **How to play** replaces **Rules** in the menu. It has pages instead of scrolling. Turning a page repaints the dialog once, and the buttons stay in place.
- Pictures are not image files. Each one is a position written as data and drawn with the tiles and marks of the real board. The engine computes the spaces a tile can reach, so a picture cannot contradict the rules. Tests check that every position could occur in a game and shows what its text says.
- An exercise is data too: a position, an instruction, a goal and the sentences for wrong taps. Taps go through `decideTap`, like in the game. A test solves every exercise with each move that meets its goal.
- The tutorial has its own state and never touches the game store. The guide is a dialog, so the chess clock stops as for every other dialog.
- A wrong space keeps the tile selected, unlike in the game, because the dashed spaces then explain the sentence below the board.
- A dialog that faces Black is turned by CSS. The board in it must know this (`isTurned`) to find the tapped space.
- Nothing opens on the first start and no progress is stored. Most starts on a shared tablet are by people who know the game.

## Consequences
A rule change in the engine changes the pictures with it, and a test fails when a text no longer fits. The texts of the guide must be kept in line with [game rules](../specs/game-rules.md) by hand.
