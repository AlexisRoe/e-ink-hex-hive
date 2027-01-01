# Security Policy

## Reporting a vulnerability

Please report vulnerabilities privately via GitHub Security Advisories on this repository. Do not open public issues for security problems.

## Threat model summary

- All data stays on the device. The app only loads its own static files and checks for a new version of itself.
- Stored data is treated as untrusted: its shape is validated and games are replayed through the rules engine ([ADR 0005](docs/decisions/0005-store-the-move-list.md)).
- An imported file is untrusted input too. Its size is limited before reading, it passes the same checks as stored data, unknown fields are dropped, and nothing changes before the player confirms ([ADR 0019](docs/decisions/0019-replay-export-import.md)).
- A strict Content-Security-Policy (`public/_headers`) blocks other origins, inline scripts and `eval`, and requires Trusted Types. The only policy accepts just the service worker URL ([ADR 0003](docs/decisions/0003-offline-first-automatic-updates.md)).
- The font is self-hosted; there are no CDNs or analytics ([ADR 0004](docs/decisions/0004-self-hosted-font.md)).
- Dependencies are pinned, installed without lifecycle scripts and audited ([ADR 0002](docs/decisions/0002-supply-chain-hardening.md)).

## Automated checks

GitHub Actions are pinned to commit SHAs and run with read-only permissions. Only the release job can write, and only to create a release. All checks except Deployment, which runs afterwards, are required before a merge into `main` ([ADR 0012](docs/decisions/0012-required-checks-and-releases.md)). Git hooks scan for secrets before each commit.

| Workflow | What it checks |
| --- | --- |
| Security | Dependency review, `npm audit` (high) and npm signatures, gitleaks secret scan of the history, zizmor audit of the workflows; also weekly |
| CodeQL | Static analysis; also weekly |
| Lint | Biome and the TypeScript type check |
| Test | Vitest with coverage thresholds |
| Build | Production build, and the offline check in Chrome |
| Deployment | After each push to `main`: the public site runs the commit, sends the security headers and works offline ([ADR 0015](docs/decisions/0015-check-after-deployment.md)) |
