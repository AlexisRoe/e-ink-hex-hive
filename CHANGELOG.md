# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [Semantic Versioning](https://semver.org/).

## [1.0.2] - 2027-01-01

### Fixed

- The app is always shown in landscape on tablets and phones, also when the device is held upright.
- Messages in the status line are no longer cut off on phones.

## [1.0.1] - 2027-01-01

### Changed

- Development and builds use Node.js 26 and TypeScript 7.
- Updated e-ink-ui-lib to 1.8.1, zustand to 5.1.1, the font package to 6.0.0 and the build tools.
- The browser checks give Chrome up to a minute to start on a busy CI machine.

## [1.0.0] - 2027-01-01

### Added

- Hive base game for two players on one device, with a rules engine ported from the prototype.
- Optional expansion tiles: mosquito, ladybug and pillbug, each off by default.
- Board with legal spaces, last-move marks, stack contents, zoom, pan and unlimited undo.
- Trays and dialogs for face-to-face or side-by-side seating.
- Menu with new game, history, settings, how to play and resigning.
- Illustrated guide "How to play" and a short interactive tutorial, both including the optional insects.
- Undo, zoom, center, refresh and menu as icons in each player's panel.
- Board backgrounds: honeycomb (default), dots, meadow, waves or plain.
- Optional chess clock with 10, 20, 30 or 60 minutes per player.
- Replay of recorded games, and export and import of the running game, history and settings as one file.
- Light and dark theme; manual and automatic screen refresh for e-ink.
- Offline use as an installable PWA with automatic updates.
- Git hooks for commit messages, secrets and lint, and a check of the public site after each deployment.
- Dialogs, form fields, tables, icons and screen refresh from e-ink-ui-lib.
