# Hive

[![Lint](https://github.com/AlexisRoe/e-ink-hex-hive/actions/workflows/lint.yml/badge.svg)](https://github.com/AlexisRoe/e-ink-hex-hive/actions/workflows/lint.yml)
[![Test](https://github.com/AlexisRoe/e-ink-hex-hive/actions/workflows/test.yml/badge.svg)](https://github.com/AlexisRoe/e-ink-hex-hive/actions/workflows/test.yml)
[![Build](https://github.com/AlexisRoe/e-ink-hex-hive/actions/workflows/build.yml/badge.svg)](https://github.com/AlexisRoe/e-ink-hex-hive/actions/workflows/build.yml)
[![Security](https://github.com/AlexisRoe/e-ink-hex-hive/actions/workflows/security.yml/badge.svg)](https://github.com/AlexisRoe/e-ink-hex-hive/actions/workflows/security.yml)
[![CodeQL](https://github.com/AlexisRoe/e-ink-hex-hive/actions/workflows/codeql.yml/badge.svg)](https://github.com/AlexisRoe/e-ink-hex-hive/actions/workflows/codeql.yml)

Hive for two players on one tablet, designed for e-ink displays. Black ink on white paper: no colours, no fades, only hard redraws. The app is a Progressive Web App: after the first visit it works fully offline, installs to the home screen and updates itself.

**Play: https://hex-hive.mnrv.cc**

![White selects a soldier ant; every space it can reach is dashed](screenshots/ant-moves.png)

## Concept

Hive is a strategy game without a board and without luck. Each player has eleven insect tiles, every insect moves differently, and you win by surrounding the opposing queen bee. That makes it a good travel game, but a bag of tiles needs a flat, steady table. An e-ink tablet is already in the luggage for reading. So:

1. **One device, two players.** The tablet lies between the players like the real game. Black's tray, tiles and dialogs face the other side.
2. **Offline first.** Planes and trains are where it is played. After one visit nothing needs a network, and that is tested with the server switched off.
3. **E-ink first.** Every change on the screen costs a visible refresh, so only what changes is redrawn, and the hive stays where it is.
4. **The app knows the rules, the players play.** It shows legal spaces and says why a tile is stuck. It gives no advice and has no computer opponent.
5. **Private and small.** No account, no server, no tracking. Games stay on the device.

It shares its structure with [e-ink-backgammon](https://github.com/AlexisRoe/e-ink-backgammon).

## How to play

1. Open https://hex-hive.mnrv.cc once and choose **Install app** or **Add to Home Screen** in the browser menu.
2. White starts. Tap a tile in your tray, then a dashed space.
3. New tiles touch your own colour and no enemy tile. Your queen must be placed by your fourth turn. After that you can also move tiles: tap one, then a dashed space.
4. Fill all six spaces around the enemy queen, with tiles of either colour.

The full rules are in the app under **Menu → Rules** and in the [rules specification](docs/specs/game-rules.md).

## Features

| Area | What you get |
| --- | --- |
| **Rules** | The complete base game: placing, the queen deadline, one hive, sliding and gaps, climbing beetles, passing, wins and draws. |
| **Help while playing** | Legal spaces, the reason why a tile cannot move, the last move, the number of filled spaces around each queen, the contents of a stack. |
| **Undo** | Any number of turns, also after the end of a game. |
| **E-ink** | Minimal redraws, a Refresh button against ghost images, optionally every 5, 10 or 20 turns. |
| **Seating** | Face to face or side by side. Dialogs can be turned to the other player. |
| **Menu** | New game, history with wins per colour, settings, rules, resigning. |
| **Display** | Light and dark theme; layouts for tablets, laptops and phones in both orientations. |
| **Offline and updates** | Installable, starts and runs without a network, updates itself without losing a game. |

## Screenshots

| | |
| --- | --- |
| ![Placing a tile](screenshots/placing.png) **Placing** a grasshopper | ![Stack](screenshots/stack.png) **Stack:** a beetle on a grasshopper |
| ![No legal move](screenshots/pass.png) **No legal move:** pass | ![White wins](screenshots/win.png) **White wins** |
| ![Menu](screenshots/menu.png) **Menu** | ![History](screenshots/history.png) **History** |
| ![Settings](screenshots/settings.png) **Settings** | ![Dark theme](screenshots/dark.png) **Dark theme** |
| ![Side by side in landscape](screenshots/side-by-side.png) **Side by side** in landscape | ![Low landscape screen](screenshots/low-landscape.png) **Low screens:** one row per player |

## Architecture

```
src/
  engine/       pure rules: positions, legal moves, results (no React)
  stores/       game, history and settings (zustand), persisted to localStorage
  storage/      localStorage access and type guards for untrusted data
  features/
    board/      SVG board, view (fit, zoom, pan), gestures, tap decisions
    tiles/      tile and insect drawings
    panel/      status line and tray of a player
    toolbar/    buttons next to the board
    dialogs/    menu, settings, history, rules, results
  hooks/        PWA update, Trusted Types, theme, screen refresh
  app/          game-screen logic and composition
```

React 19, TypeScript, zustand, Vite with vite-plugin-pwa, Biome, Vitest; hosted on Cloudflare Workers as static files.

## Development

Requirements: Node.js as in `.nvmrc`, npm, and Chrome for the last two commands.

```sh
nvm use
npm ci
npm run dev             # development server
npm run check           # lint, types, tests with coverage, build
npm run security        # npm audit and signatures
npm run verify:offline  # play the build with the server stopped
npm run screenshots     # README screenshots, needs `npm run preview`
```

## Release and deployment

- Changes go through pull requests into `main`. All checks are required.
- To release, bump `package.json`, update [CHANGELOG.md](CHANGELOG.md) and write `docs/releases/vX.Y.Z.md` in the pull request. After the merge, push the tag `vX.Y.Z`; the Release workflow publishes the document as a GitHub release ([ADR 0012](docs/decisions/0012-required-checks-and-releases.md)).
- The site is served by Cloudflare Workers ([ADR 0007](docs/decisions/0007-deploy-via-cloudflare-workers.md)).

## Further documentation

- Specifications: [game rules](docs/specs/game-rules.md), [user interface](docs/specs/user-interface.md), [data and offline use](docs/specs/data-and-offline.md)
- [Architecture decisions](docs/decisions), [release documents](docs/releases), [changelog](CHANGELOG.md), [security policy](SECURITY.md)

## License

[MIT](LICENSE) for the code. Hive was designed by John Yianni and is published by Gen42 Games. This is an independent project, not affiliated with them.
