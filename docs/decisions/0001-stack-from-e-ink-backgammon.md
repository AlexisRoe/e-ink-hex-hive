# 0001. Take stack and structure from e-ink-backgammon

Date: 2027-01-01 · Status: accepted

## Context
e-ink-backgammon already solves the same problem: an offline game for two players on one e-ink tablet. Its setup has proven itself over many releases.

## Decision
Hive uses the same stack (React, TypeScript strict, Vite, vite-plugin-pwa, zustand, Biome, Vitest), the same folders (`engine`, `stores`, `storage`, `features`, `hooks`, `app`), file suffixes, conventions, menus, dialogs, pipelines and the same pinned dependency versions. Nothing was added to the dependencies. Shared parts are copied, not extracted into a library.

## Consequences
Both games are operated and read the same way. A fix in a copied part (dialogs, PWA update, Trusted Types) has to be carried over by hand.
