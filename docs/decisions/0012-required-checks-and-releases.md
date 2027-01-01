# 0012. Required checks and releases from tags

Date: 2027-01-01 · Status: accepted

## Context
Whatever reaches `main` gets deployed (ADR 0007), and release notes should be reviewed like code.

## Decision
- Each concern has its own workflow: Lint, Test, Build (with the offline check), Security and CodeQL.
- The ruleset for `main` requires a pull request and all of these checks.
- Releases: the release document `docs/releases/vX.Y.Z.md` is part of the pull request. After the merge, pushing the tag `vX.Y.Z` starts the Release workflow. `scripts/check-release.sh` refuses it unless the tag matches `package.json`, the document exists and the commit is on `main`. Then a GitHub release is created with the document as its text.

## Consequences
Renaming a job means updating the ruleset. A wrong tag creates no release; delete it, fix the cause and tag again.
