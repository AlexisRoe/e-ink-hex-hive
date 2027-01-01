# 0007. Deploy via Cloudflare Workers

Date: 2027-01-01 · Status: accepted

## Context
The app is a set of static files and needs HTTPS and security headers. Installed apps and saved games are bound to the origin.

## Decision
- Cloudflare Workers serves `dist` as static assets on **https://hex-hive.mnrv.cc** (`wrangler.jsonc`). `workers.dev` and preview URLs are off, so there is one origin.
- The app is called **Hive**. Repository, Worker and subdomain are called *hex-hive* to keep the name free for another project.
- `public/_headers` sets the CSP, HSTS and the other security headers.
- The first versions were deployed from a development machine with `npx wrangler deploy`. Since then the repository is connected to Cloudflare Workers Builds, as for the sibling games: every push to `main` is built and deployed.
- No Cloudflare credentials in GitHub; GitHub Actions never deploy.

## Consequences
Whatever is merged goes live, so the required checks are the quality gate (ADR 0012). The Deployment workflow checks the public site afterwards (ADR 0015). Changing the domain would orphan installed apps and saved games.
