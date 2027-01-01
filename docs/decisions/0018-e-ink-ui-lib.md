# 0018. Controls from e-ink-ui-lib

Date: 2027-01-01 · Status: accepted

## Context
e-ink-ui-lib is the author's component library for e-ink tablets. Hive had its own buttons, form fields, tables and dialogs. Hive stays fully offline, keeps its strict CSP, its font and its focus outlines, and repaints as little as possible (ADR 0004, 0008).

Version 1.7.0 shipped one script and one stylesheet with 2 MB of fonts and a global reset without focus outlines. Hive's needs went into 1.8.0: a dialog that can be turned, tabs of constant height, screen refresh, update checks, more icons, one file per module and one stylesheet per component.

## Decision
`e-ink-ui-lib` is a dependency, pinned exactly, from npm only. It has the same author and is published with provenance. Everything it offers is used before writing a control:

| Part | From the library |
| --- | --- |
| Dialogs | `Modal`, `Title`, in the wrapper `Modal` that knows who sits where |
| Settings | `Tabs`, `Input`, `Checkbox`, `RadioInput`, the last in the typed wrapper `RadioGroup` |
| Buttons, history | `Button`, `Button.Outlined`, `Table` |
| Tool icons | `IconArrowBackUp`, `IconZoomIn`, `IconZoomOut`, `IconFocusCentered`, `IconRotateClockwise`, `IconMenu2` |
| Behaviour | `useScreenRefresh`, `ScreenRefresh`, `useStableCallback`, `useEventListener`, `useDebounce`, `scheduleUpdateChecks` |

These stay local:

| Part | Why |
| --- | --- |
| Theme | `ThemeProvider` has no dark theme and loads the global reset; the library's tokens are set from Hive's theme instead |
| Storage | `useLocalStorage` does not validate; stored data is untrusted (ADR 0005) |
| Text, build information | `Text` adds nothing to `p`; `Description` loses the list semantics |
| Board, tiles, tray, tool buttons | The game itself |

`src/styles/eink-ui-lib.css` imports the tokens and the stylesheets of the used components only.

## Consequences
Fixes to controls arrive with library updates. Hive's look lives in `app.css` as overrides of `.eink-` classes, so an update needs a look at the dialogs. The script is about 15 kB (gzip) larger than with own controls, mostly the icon registry every library button brings along.
