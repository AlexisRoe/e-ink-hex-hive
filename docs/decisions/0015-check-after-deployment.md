# 0015. Check after deployment

Date: 2027-01-01 · Status: accepted

## Context
Cloudflare deploys every push to `main` by itself (ADR 0007). The checks before the merge test the build, not the public site: a failed deployment, a missing header or a broken offline start there would go unnoticed.

## Decision
- The build writes `version.json` with version, commit and build time. It is served with `no-cache` and is not in the service worker's cache, so it always names the version that is online.
- After every push to `main` the Deployment workflow runs `scripts/verify-deployment.mjs`. It asks for `version.json` every 15 seconds and fails if the commit is not live after 10 minutes. Then it checks the version, the headers from `public/_headers`, caching, manifest and icons, the redirect to HTTPS, and in Chrome starting, placing a tile and reloading without a network.
- Chrome's whole network traffic goes through a local proxy (`scripts/network-switch.mjs`), which is then shut down. The offline emulation of the DevTools applies per target and would not cover the service worker. A request that succeeds before and fails afterwards proves that the network is off.
- The script has no dependencies (as in ADR 0011), so the workflow installs no packages. It needs no credentials.

## Consequences
- The workflow runs after the merge. It is not a required check and cannot prevent a bad version from going live; it reports it.
- A newer push cancels the check of the older commit.
- Cloudflare may send a bot check to GitHub's machines. The script reports this as a block, not as a failed deployment; `npm run verify:deployment` does the same check from another machine.
