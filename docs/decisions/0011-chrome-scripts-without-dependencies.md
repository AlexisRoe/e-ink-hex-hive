# 0011. Screenshots and offline check without dependencies

Date: 2027-01-01 · Status: accepted

## Context
README screenshots and the offline check need a real browser. A browser automation package would be a large dependency.

## Decision
`scripts/chrome.mjs` drives the installed Chrome over the DevTools protocol with Node's own `WebSocket`. `scripts/screenshots.mjs` takes the scenes in `scripts/screenshot-scenes.json`; `scripts/verify-offline.mjs` is the offline check (ADR 0003). Both use the sample games of the tests.

## Consequences
Chrome is required; its path can be set with `CHROME_PATH`.
