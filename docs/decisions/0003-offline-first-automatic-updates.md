# 0003. Offline first with automatic updates

Date: 2027-01-01 · Status: accepted

## Context
The game is played on planes, in cars and on tablets that are rarely online. It has to start and run without a network, and updates should arrive without a prompt.

## Decision
- vite-plugin-pwa (Workbox `generateSW`) precaches every build file: HTML, JS, CSS, font, icons and manifest. There are no runtime requests.
- `autoUpdate` with `skipWaiting` and `clientsClaim`: a new version activates and reloads by itself. The app looks for one at start, every hour, when it becomes visible and when the connection returns.
- The running game is saved after every move (ADR 0005), so a reload loses only an open dialog or a selection.
- The CSP requires Trusted Types; the only policy accepts `/sw.js`. The Workbox runtime is inlined, so the worker imports nothing.
- `npm run verify:offline` proves it: it serves the build with the production headers, installs the app in headless Chrome, **stops the server**, reloads and plays on. Then it puts a newer build online and waits until the app has switched to it by itself with the running game. CI runs it on every pull request.

## Consequences
The first visit needs a connection. After that the app works offline until the browser's site data is deleted.
