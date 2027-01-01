# 0012. Required checks and releases from tags

Date: 2027-01-01 · Status: accepted

## Context
Whatever reaches `main` gets deployed (ADR 0007), and release notes should be reviewed like code.

## Decision
- Each concern has its own workflow: Lint, Test, Build (with the offline check), Security and CodeQL.
- The ruleset for `main` requires a pull request and all of these checks. The Deployment workflow runs after the merge and is not required (ADR 0015).
- Git hooks report problems before the push. `commit-msg` checks the message against Conventional Commits with commitlint. `pre-commit` scans the staged changes for secrets with gitleaks and checks the staged files with Biome. This adds the development dependencies husky, `@commitlint/cli` and `@commitlint/config-conventional`, as in e-ink-game-arcade.
- Releases: the release document `docs/releases/vX.Y.Z.md` is part of the pull request. After the merge, pushing the tag `vX.Y.Z` starts the Release workflow. `scripts/check-release.sh` refuses it unless the tag matches `package.json`, the document exists and the commit is on `main`. Then a GitHub release is created with the document as its text.

## Consequences
Renaming a job means updating the ruleset. A wrong tag creates no release; delete it, fix the cause and tag again.

npm lifecycle scripts are off (ADR 0002), so `npm ci` does not set up the hooks: run `npm run prepare` once after cloning, and once in every additional worktree. gitleaks must be installed; without it `pre-commit` refuses the commit. Hooks can be skipped, so the required checks stay the gate; commit messages are only checked locally.
