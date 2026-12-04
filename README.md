# Magical Athlete Online

A TypeScript monorepo for a server-authoritative browser implementation of the original 36-racer edition of *Magical Athlete*.

> **Project status:** foundation in progress. No racer ability is considered implemented or verified yet. Original artwork and card text must be supplied from a legally obtained copy of the game.

## Architecture

- `apps/web`: React, Vite, Tailwind CSS, Framer Motion, and SVG track rendering.
- `apps/server`: Fastify, Socket.IO, persistence, rooms, and authoritative action processing.
- `packages/game-engine`: deterministic rules, movement, triggers, scoring, and tournaments. No React, browser, socket, or database imports.
- `packages/game-data`: stable racer, ability, track, and rules data. No runtime infrastructure imports.
- `packages/bot-engine`: bots using the same legal-action interface as human players.
- `packages/shared`: shared types, Zod schemas, and event contracts.
- `prisma`: PostgreSQL schema and migrations.
- `tests`: cross-package rules, integration, multiplayer, and browser tests.
- `docs`: architecture, rules, source audit, API, testing, deployment, and progress records.

The server owns game state. Clients submit versioned action requests; they never mutate authoritative state directly.

## Prerequisites

- Node.js 22 or newer
- npm 10 or newer
- Docker Desktop (for PostgreSQL and Redis)

Docker is not installed in the initial authoring environment, so the Compose configuration is provided but has not been executed here.

## Setup

```powershell
Copy-Item .env.example .env
npm install
docker compose up -d
npm run db:generate
npm run db:migrate
npm run dev
```

The web app runs at `http://localhost:5173`; the API and Socket.IO server run at `http://localhost:3001`.

## Verification

```powershell
npm run typecheck
npm test
npm run db:validate
npm run build
npm run test:e2e
```

Playwright browsers must be installed once with `npx playwright install`.

The production server is bundled into `apps/server/dist/server.js` by
`scripts/build-server.mjs` (esbuild). Typecheck still runs first, so `npm run build`
fails on type errors; the bundle exists because the workspace packages export
TypeScript sources and plain `node` cannot load emitted extensionless ESM imports.

## Source-verification policy

Racer IDs are stable and all gameplay logic must use those IDs rather than display names. Card text extracted from a PDF is not automatically authoritative. The transcription audit in `docs/racer-transcription-audit.md` records the source, verification state, and tests for every racer.

Local Ollama vision models may assist transcription, but ambiguous output must be reviewed against high-resolution card images. Do not invent missing rules.

## Deploying

`render.yaml` deploys the whole app as a single Render web service (SPA, API, and
Socket.IO on one origin):

```text
build: npm ci && npm run build:render
start: npm run start
```

See `docs/deployment.md` for the blueprint walkthrough, environment variables,
verification steps, and the current in-memory-state limits.

## Current milestone

The headless core rules engine is working: typecheck, 170 unit/integration tests, Prisma validation, production builds, and 4 browser tests pass. Standard, two-player, and three-player double-racer drafts and four-race tournaments run in automated simulations. All 36 card transcriptions are verified following explicit user rulings.

No racer abilities or original track geometry are enabled yet. See `docs/development-progress.md` and `docs/technical-implementation-report.md` for details.
