# CLAUDE.md

Guidance for Claude Code in this repository.

## Purpose
Offline-first PWA: the board game Hive for two players on one e-ink tablet, live at https://hex-hive.mnrv.cc. The app is called "Hive"; repository, Worker and subdomain are "hex-hive". The prototype (`prototype_hive/`) and icon sources (`logos/`) are git-ignored. UI texts are English. The sibling project e-ink-backgammon is the template for structure and conventions (ADR 0001).

## Commands
- `npm run dev` / `npm run build` / `npm run preview`
- `npm test` / `npm run test:watch` / `npm run coverage`; single file: `npx vitest run path/to/file.test.ts`
- `npm run typecheck`, `npm run lint`, `npm run lint:fix`, `npm run format`
- `npm run verify:offline` — plays the build in Chrome with the server stopped (needs `npm run build`)
- `npm run verify:deployment -- <url> <commit>` — checks a deployed site: version, headers, offline start (ADR 0015)
- `npm run screenshots` — README screenshots from a running `npm run preview` (needs Chrome, ADR 0011)
- `npm run security` — npm audit + signature check
- `npm run check` — lint + typecheck + coverage + build. Run it and `verify:offline` before considering any change done.
Use `npm ci` to install, then once per clone and worktree `npm run prepare` for the git hooks (needs `gitleaks`; lifecycle scripts are off). Node version: `.nvmrc` (`nvm use`).

## Architecture
- `src/engine/` pure rules (ADR 0006); `src/stores/` game, history, settings; `src/storage/` validated localStorage (ADR 0005); `src/features/` board, tiles, panel, toolbar, dialogs; `src/app/` composition.
- The position is always derived from the move list. Never store or edit a position directly.
- `src/engine/scenarios.json` is the acceptance test of the rules. Do not change expectations to make a test pass.
- Tunables in `src/config/*.config.ts`, fixed value sets in `*.constants.ts`. Name magic numbers; SVG path data and UI text stay inline.
- Components only render; behaviour lives in hooks, calculations in pure `*.utils.ts`.
- Persisted field names never change without a new storage key.

## UI rules
- Behaviour is specified in `docs/specs/`; update it with the code.
- Plain CSS in `src/styles/app.css` with the theme tokens. No transitions, fades or animations (e-ink).
- Change only DOM nodes that show something new (ADR 0008). The view must not move when a tile is selected.
- SVG only through JSX; never `innerHTML` or `dangerouslySetInnerHTML`.
- Always landscape (ADR 0022): size rules use `@container app` and `cqh`, never `@media` or `vh`; measure the board with `areaSize` / `areaPoint`.
- Tile colours are fixed in both themes.
- Use e-ink-ui-lib before writing a control, hook or icon (ADR 0018): `Button` (primary), `Button.Outlined` (others, `size="sm"` for minor ones), `Checkbox`, `Input` (`useClear={false}`), `Table` (`stickyHeader wrap`, rows `selectable={false}`), `useStableCallback`, `useEventListener`. For dialogs, tabs and radio buttons use the wrappers in `src/features/dialogs` (`Modal`, `Tabs`, `RadioGroup`).
- A library component not used before also needs its stylesheet in `src/styles/eink-ui-lib.css`. Never import the library's `style.css` or `ThemeProvider`.
- Shared wrappers in `src/features/dialogs/`: `Modal` (title, Escape, turning; `list` keeps all but `.scroll` in place), `Tabs` (constant height), `RadioGroup` (typed values: `legend`, `options`, `value`, `onChange`). Put buttons in `<div className="row">`.

## File naming
Suffix states the purpose: `*.component.tsx`, `*.hook.ts`, `*.store.ts`, `*.utils.ts`, `*.constants.ts`, `*.config.ts`, `*.types.ts`, tests `*.test.ts(x)` co-located. Lowercase, dash-separated.

## Documentation
- JSDoc on every exported symbol (purpose, not internals). Comments only when necessary.
- Blank line before and after control structures and before `return`, unless first or last in its block.
- Every architectural or tooling decision gets an ADR in `docs/decisions/NNNN-title.md`.

## Security
- Keep the CSP in `public/_headers` strict; no third-party origins, no `eval`.
- Pin exact dependency versions and action SHAs; justify new dependencies in an ADR. Never commit secrets.

## Git and releases
- Commit messages follow Conventional Commits. The hooks in `.husky/` check message, secrets and lint (ADR 0012); never skip them.
- Feature branches and pull requests into `main`; all checks are required (ADR 0012). Renaming a CI job means updating the ruleset.
- Release: bump `package.json`, update `CHANGELOG.md`, write `docs/releases/vX.Y.Z.md`, merge, wait for the Deployment workflow to pass (ADR 0015), then tag the commit on `main` with `vX.Y.Z` and push the tag. The Release workflow publishes the document.
