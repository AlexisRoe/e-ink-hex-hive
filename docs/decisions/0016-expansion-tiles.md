# 0016. Optional expansion tiles

Date: 2027-01-01 · Status: accepted

## Context
Mosquito, ladybug and pillbug extend the base game. Players who want the plain game must not notice them, and saved games must keep loading. The pillbug is the first tile that moves other tiles, including those of the opponent.

## Decision
- Each tile is switched on by itself and is off by default. A game stores its choice in `expansions`, because the settings may change while it runs. A missing field means the base game, so the storage key stays `hive_game_v1`.
- `initialPosition` and `replayMoves` take the expansions and default to none.
- An ability move is stored as `["m", from, to]`. It has the same effect as if the tile had moved by itself: it becomes the last tile played. One rule on the last tile played therefore covers both restrictions, that it cannot be taken and that a tile moved by the opponent rests. `Position.last` is now part of the rules, not only of the display.
- On the board the pillbug is tapped first, then the tile, then the space. When a mosquito can both climb onto a tile and take it, the first tap takes, because that can be reversed, and a second tap climbs. A separate button or dialog would cost a tap on every use and more repainting.
- The rules are checked by own scenarios, random games and the move counts published for the Mzinga engine.

## Consequences
Every caller of `replayMoves` must pass the expansions of the game, or the replay stops at the first expansion tile. Undecided rule questions are settled in [game rules](../specs/game-rules.md#expansion-tiles).
