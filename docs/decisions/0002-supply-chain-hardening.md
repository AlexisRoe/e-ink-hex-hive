# 0002. Supply-chain hardening

Date: 2027-01-01 · Status: accepted

## Context
npm packages and GitHub Actions run code on developer machines and in CI.

## Decision
- Exact versions (`save-exact`), installed with `npm ci`; npm lifecycle scripts are off (`ignore-scripts=true`).
- `npm run security` runs `npm audit` (fails from high) and verifies npm signatures.
- GitHub Actions are pinned to commit SHAs, run with read-only permissions and do not persist credentials. Only the release job may write, and only releases.
- Dependabot proposes updates weekly after a 7-day cooldown.

## Consequences
Updates need a pull request. `npm audit` currently reports 4 moderate findings in `vite-plugin-pwa` → `workbox-build` → `glob`/`minimatch`. They affect only the build on our own files, and npm's only offered fix is a breaking change, so they are deferred until a fixed version ships.
