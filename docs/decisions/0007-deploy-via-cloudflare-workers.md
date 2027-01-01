# 0007. Deploy via Cloudflare Workers

Date: 2027-01-01 · Status: accepted

## Context
The app is a set of static files and needs HTTPS and security headers. Installed apps and saved games are bound to the origin.

## Decision
- Cloudflare Workers serves `dist` as static assets on **https://hex-hive.mnrv.cc** (`wrangler.jsonc`). `workers.dev` and preview URLs are off, so there is one origin.
- The app is called **Hive**. Repository, Worker and subdomain are called *hex-hive* to keep the name free for another project.
- `public/_headers` sets the CSP, HSTS and the other security headers.
- The first versions were deployed from a development machine with `npx wrangler deploy`. The target is the same as for the sibling games: Cloudflare Workers Builds deploys every push to `main`. It is connected once in the Cloudflare dashboard.
- No Cloudflare credentials in GitHub; GitHub Actions never deploy.

## Consequences
Until Workers Builds is connected, a merge does not deploy by itself. Changing the domain would orphan installed apps and saved games.
