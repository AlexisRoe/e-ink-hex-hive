# 0022. Always landscape

Date: 2027-01-01 · Status: accepted · Changes the orientation in [ADR 0010](0010-layout-and-menu.md)

## Context
The app followed the device (`orientation: any`) and became narrow when the tablet was turned. The game is meant for landscape. `orientation` in the manifest only applies to the installed app, some platforms ignore it, and an installed copy may keep the old value for a while.

## Decision
- The manifest declares `orientation: landscape`, as in e-ink-backgammon.
- Where the page is upright anyway, on a device with a touch screen, `app.css` draws the `body` turned by 90° to the right. It sets `--app-sideways`, and `board-area.utils.ts` converts sizes and pointer positions of the board.
- Size rules are container queries on the `body` (`@container app`, `cqh`), because media queries would see the upright screen.
- A narrow window on a computer without a touch screen is not turned. Nobody turns a laptop.

## Consequences
New size rules must use `@container app`, not `@media`. Code that measures the board must use `areaSize` and `areaPoint`. `verify:offline` checks the size and a tap on a tablet held upright. The on-screen keyboard follows the device, so in a browser tab held upright it appears upright.
