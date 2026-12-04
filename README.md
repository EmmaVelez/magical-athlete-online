# Magical Athlete Online

A TypeScript monorepo for a server-authoritative browser implementation of the original 36-racer edition of *Magical Athlete*.

> **Project status:** playable hot-seat vertical slice with live Normal bots and a simulation runner. The deterministic rules engine, all 36 ability handlers, both verified tracks, server-authoritative actions, the browser game flow, bot seats, and headless tournament simulation are implemented and tested. Authentication, persistence, and reconnect recovery remain future work. Original artwork and card text must be supplied from a legally obtained copy of the game.

## Architecture

- `apps/web`: React, Vite, Tailwind CSS, Framer Motion, and SVG track rendering.
- `apps/server`: Fastify, Socket.IO, persistence, rooms, and authoritative action processing.
- `packages/game-engine`: deterministic rules, movement, triggers, scoring, and tournaments. No React, browser, socket, or database imports.
- `packages/game-data`: stable racer, ability, track, and rules data. No runtime infrastructure imports.
- `packages/bot-engine`: bots using the same legal-action interface as human players, plus the headless simulation runner.
- `packages/shared`: shared types, Zod schemas, and event contracts.
- `prisma`: PostgreSQL schema and migrations.
- `tests`: cross-package rules, integration, multiplayer, and browser tests.
- `docs`: architecture, rules, source audit, API, testing, deployment, and progress records.

The server owns game state. Clients submit versioned action requests; they never mutate authoritative state directly.

### Race playback

After each action the web client replays the new movement history one space at a
time instead of teleporting tokens. Stops that trigger something — an arrow
chain, an ability-driven move, a rock, a star, a trip, an elimination, or the
finish line — pause playback and show a banner naming the racer and ability
responsible. The engine records these effects in `currentRace.effectLog` so the
client can attribute trips and other automatic effects accurately. Long bot
chains play back faster, and suspended ability decisions settle before the
replayed move continues.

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

### Bot seats

In the setup screen, mark any seat after Player 1 as a Normal bot. Bots start
ready and the server resolves their draft picks, racer selections, turns, and
ability decisions before returning the next human decision. The host can also
add a bot before the draft:

```powershell
POST /api/games/:id/bots
{ "requesterId": "player-1", "name": "Botty", "difficulty": "NORMAL" }
```

### Bot simulation

`npm run sim` runs complete four-race tournaments through the real
`GameService` and the same legal-action interface used by human players:

```powershell
npm run sim -- --games 100 --mode all --seed stress
npm run sim -- --games 20 --mode three-player-double --bot easy --verbose
```

Options: `--games`, `--seed`, `--mode` (`standard`, `two-player`,
`three-player-double`, `all`), `--players` (standard mode, 3–6), `--bot`
(`normal` or `easy`), `--verbose`, and `--help`. The command prints JSON with
per-mode completion counts, average steps, average ability decisions, and the
first failing seeds; it exits non-zero if any game does not finish. The runner
declines a chain of optional activations after a bounded count so mutually
re-triggering abilities cannot hang a game.

The production server is bundled into `apps/server/dist/server.js` by
`scripts/build-server.mjs` (esbuild). Typecheck still runs first, so `npm run build`
fails on type errors; the bundle exists because the workspace packages export
TypeScript sources and plain `node` cannot load emitted extensionless ESM imports.

### Pixel art

`.opencode/skills/pixelart/` is a project-local OpenCode skill adapted from
[YoYoPixel](https://github.com/SbName/yoyopixel) (MIT). It generates
self-contained pixel-art HTML files, from 8×8 icons to canvas scenes and
tilesets, and can export PNGs. Generated examples live in
`apps/web/public/pixel-art/` and are served at `/pixel-art/<name>.html`.

Ask for a prompt such as `32x32 racer sprite` or
`192x128 magical race track at night`.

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

The playable browser vertical slice is working: typecheck, 205 unit/integration tests, Prisma validation, production builds, and 8 Playwright desktop/mobile tests pass. The web app supports hot-seat lobby, draft, racer selection, the SVG race board, turn actions, ability decisions, race scoring, and a complete four-race tournament. Any non-host seat can be marked as a Normal bot, and the server plays those seats automatically through the same legal-action pipeline. Actions support optional idempotency keys, and concurrent games remain isolated. Standard, two-player, and three-player double-racer drafts and four-race tournaments also run in automated simulations. `npm run sim` drives the Normal or Easy bot through thousands of complete tournaments and reports per-mode statistics and failing seeds. All 36 card transcriptions and ability handlers are verified/implemented following explicit user rulings.

Racer records remain disabled for release until scoring-chip values are verified, but the development web slice drafts every verified racer. Both original track layouts are user-verified. See `docs/development-progress.md` and `docs/technical-implementation-report.md` for details.
