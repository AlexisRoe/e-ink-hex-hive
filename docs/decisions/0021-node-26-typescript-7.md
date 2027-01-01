# 0021. Node.js 26 and TypeScript 7

Date: 2027-01-01 · Status: accepted

## Context
The project started on Node.js 24 and TypeScript 6. Node.js 26 is the current LTS line, and TypeScript 7 is the current major version.

## Decision
- `.nvmrc` pins Node.js 26.15.1, and `engines` requires at least that version. CI reads `.nvmrc`.
- `typescript` is 7.1.2. It only checks types; Vite compiles the code.
- `@types/node` follows the major version of Node.js in `.nvmrc`.

## Consequences
Every clone needs `nvm install` once. The app in the browser is not affected by the Node.js version.
