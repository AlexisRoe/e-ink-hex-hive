# Data and offline use

## Stored data

Everything is in the browser's localStorage of `https://hex-hive.mnrv.cc`. Nothing is sent anywhere.

| Key | Content |
| --- | --- |
| `hive_game_v1` | `id`, `names`, `moves`, `resigned` (player or `null`), `recorded` |
| `hive_history_v1` | List of `n`, `gameId`, `end`, `names`, `how` (`surrounded`, `resigned`, `unfinished`), `outcome` (`0` White, `1` Black, `"draw"`, `null`), `turns` |
| `hive_settings_v1` | `names`, `flip`, `theme`, `autoRefresh`, `background` |

Loading never fails: an unreadable game becomes a new one, a move list is kept up to its first illegal move, invalid history entries are dropped and invalid settings fall back to their defaults. Field names change only together with the key.

## Offline requirements

1. After one visit the app starts without a network, including font and icons.
2. The running game, history and settings are complete after a restart.
3. Every function works offline.
4. A new version installs by itself as soon as there is a connection, without losing a game.

`npm run verify:offline` checks this in Chrome: start, font, saved game and playing on with the server switched off, then the update to a newer build with the running game.

`/version.json` names the version, commit and build time that is online. It is never cached. `npm run verify:deployment` uses it to check the public site (ADR 0015).
