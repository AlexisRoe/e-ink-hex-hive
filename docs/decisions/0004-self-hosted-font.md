# 0004. Self-hosted font

Date: 2027-01-01 · Status: accepted

## Context
Atkinson Hyperlegible is easy to read on e-ink. Loading it from a font service would break offline use and leak requests.

## Decision
The font comes from `@fontsource/atkinson-hyperlegible` (Latin, 400 and 700), is bundled and precached.

## Consequences
No third-party requests. Characters outside Latin fall back to the system font.
