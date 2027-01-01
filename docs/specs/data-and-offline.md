# Data and offline use

## Stored data

Everything is in the browser's localStorage of `https://hex-hive.mnrv.cc`. Nothing is sent anywhere.

| Key | Content |
| --- | --- |
| `hive_game_v1` | `id`, `names`, `expansions` (`M`, `L`, `P`, each `true` or `false`), `moves`, `resigned` (player or `null`), `recorded`, optional `clock` (`limit` and `used` per player in ms) |
| `hive_history_v1` | List of `n`, `gameId`, `end`, `names`, `how` (`surrounded`, `resigned`, `time`, `unfinished`), `outcome` (`0` White, `1` Black, `"draw"`, `null`), `turns`, optional `moves` and `expansions` for a replay |
| `hive_settings_v1` | `names`, `flip`, `theme`, `autoRefresh`, `background`, `clockMinutes`, `expansions` |

Loading never fails: an unreadable game becomes a new one, a move list is kept up to its first illegal move, invalid history entries are dropped and invalid settings fall back to their defaults. A game with a missing or invalid `clock` is a game without a clock. A missing or invalid expansion tile counts as off, so games saved before they existed still load.

A running clock is saved every 10 seconds, with every move and when the app is hidden or closed. Time while the app is closed does not count; a crash gives back at most the last 10 seconds.

Field names change only together with the key.

### Moves in the history

Every recorded game keeps its result. The newest 100 games of up to 500 turns also keep `moves` and `expansions`, about 1 MB at most, so they can be replayed. Games recorded before that, and entries whose moves are damaged or do not match `turns`, are listed without a replay. Stored moves are played through the rules when a replay starts; it ends before the first illegal move and says so.

A game has one entry. A later result replaces it, but an unfinished game never replaces a result.

When the storage is full, the history is saved without any moves, so that the results stay. If even that fails, changes last until the app is closed and the last saved state stays in the storage.

## Export and import

One JSON file, `hive-YYYY-MM-DD.json` with the local date:

| Field | Content |
| --- | --- |
| `format` | `"hive-export"` |
| `version` | `1`; goes up when older apps can no longer read the file |
| `game` | The running game as stored, or `null` when none is running. A finished game is in the history. |
| `history` | All entries as stored, with their moves |
| `settings` | The settings as stored |

The file is saved as a download. Where the browser can share files, the share sheet is offered too; the same content is then a text file (`.txt`), because browsers refuse to share JSON files. The import reads both.

An imported file is untrusted ([ADR 0019](../decisions/0019-replay-export-import.md)):

1. Files over 5 MB are refused before they are read.
2. Anything that is not JSON with this `format`, or has a newer `version`, is refused with a message. Nothing changes.
3. The content passes the same checks as stored data. Moves are played through the rules: a running game is kept up to its first illegal move, a history entry with an illegal move loses only its replay. Unknown fields and invalid entries are dropped.
4. A summary shows what the file contains. Only parts that replace nothing are selected at first: new games, a running game if none is running here, and settings if they still have their default values.

After the confirmation:

- **History:** games whose `gameId` is missing here are added, all entries are ordered by end and numbered again. Importing a file twice adds nothing.
- **Running game:** replaces the one on the board. A different game that was running goes to the history as unfinished.
- **Settings:** replace all settings. A running game keeps its names, tiles and clock; an empty one starts again with the new settings.

If the history does not fit into the storage, nothing is imported.

## Offline requirements

1. After one visit the app starts without a network, including font and icons.
2. The running game, history and settings are complete after a restart.
3. Every function works offline.
4. A new version installs by itself as soon as there is a connection, without losing a game.

`npm run verify:offline` checks this in Chrome: start, font, saved game and playing on, exporting and importing with the server switched off, then the update to a newer build with the running game.

`/version.json` names the version, commit and build time that is online. It is never cached. `npm run verify:deployment` uses it to check the public site (ADR 0015).
