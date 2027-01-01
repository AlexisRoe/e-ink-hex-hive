# 0006. Pure rules engine, ported from the prototype

Date: 2027-01-01 · Status: accepted

## Context
The prototype has a tested engine with 32 rule scenarios as plain data.

## Decision
`src/engine/` is a typed port without React or browser APIs. Positions are never modified. `scenarios.json` is taken over unchanged and runs as the acceptance test, together with the move counts published for the Mzinga engine (depth 1–5) and 150 random games that check the invariants.

Two rules go beyond the original prototype specification, as in the prototype's engine: a slide is also refused when it would lose contact with the hive, and beetles obey the gap rule at every height.

## Consequences
The rules can be changed and tested without the UI. See [game rules](../specs/game-rules.md).
