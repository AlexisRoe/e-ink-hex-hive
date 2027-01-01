# 0018. Controls from e-ink-ui-lib

Date: 2027-01-01 · Status: accepted

## Context
e-ink-ui-lib is the author's component library for e-ink tablets. Hive had its own buttons, form fields and tables. Hive stays fully offline, keeps its strict CSP, its font and its focus outlines, and repaints as little as possible (ADR 0004, 0008).

Version 1.7.0 ships one script and one stylesheet. The stylesheet brings 2 MB of fonts and a global reset that removes every focus outline and scrollbar. Importing any single hook also pulls in the barcode and QR code generators, because they run on import.

## Decision
`e-ink-ui-lib` 1.7.0 is a dependency, pinned exactly, from npm only. It has the same author and is published with provenance; its own dependencies (`@tabler/icons-react`, `jsbarcode`, `qrcode-generator`) are already bundled in it, and the last two do not reach the app.

| Part | Source | Why |
| --- | --- | --- |
| Buttons in dialogs, stack list, Pass | `Button`, `Button.Outlined` | |
| Show all games | `Checkbox` | |
| Choices in the settings | `RadioInput`, in the typed wrapper `RadioGroup` | |
| Player names | `Input` | |
| History | `Table` | |
| Dialog heading, turn icon | `Title`, `IconRefresh` | |
| Escape, resize, refresh frames | `useEventListener`, `useDebounce`, `useInterval` | |
| `Modal` | local | The library's has no focus on opening, no Escape, no accessible name and no fixed header; it cannot be turned |
| `Tabs` | local | The library's are not announced as tabs and change the height of the dialog |
| Theme | local | `ThemeProvider` has no dark theme and loads the global reset; the library's tokens are set from Hive's theme instead |
| Toolbar icons | local | Undo, zoom and center are missing |
| Screen refresh, update checks, stable callback | local | Missing |
| Storage | local | `useLocalStorage` does not validate; stored data is untrusted (ADR 0005) |
| Text, build information | plain `p` and `dl` | `Text` adds nothing; `Description` loses the list semantics |
| Board, tiles, tray | local | The game itself |

`eink-ui-lib.plugin.ts` adapts the package during the build: it keeps only the tokens and the used component styles, and marks the two generators as free of side effects so the bundler drops them. It fails the build when a new version no longer matches.

| Size (gzip) | Before | After |
| --- | --- | --- |
| Script | 263.9 kB (84.4 kB) | 293.0 kB (92.5 kB) |
| Styles | 7.8 kB (2.4 kB) | 21.9 kB (4.7 kB) |
| Precache | 384.3 KiB | 426.5 KiB |

About half of the script growth is the icon registry, which every button brings along.

## Consequences
Fixes to controls arrive with library updates. Hive's look lives in `app.css` as overrides of `.eink-` classes, so an update needs a look at the dialogs. Library 1.8.0 is planned to add a turnable modal, tabs, the missing icons and hooks, styles per component and a package that can be tree-shaken; the plugin and most local parts can go then.
