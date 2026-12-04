# Technical Implementation Report

Date: 2026-12-04

Milestone: Playable browser vertical slice with live bots

## Executive summary

The repository now has a working TypeScript monorepo, a deterministic headless rules engine, a complete 36-entry stable racer registry, all 36 implemented ability handlers, a Prisma/PostgreSQL schema, a Fastify API, a playable React web vertical slice, a source-transcription audit, live Normal bot seats, and a headless simulation runner. Complete standard, two-player, and three-player double-racer tournaments can run without a browser. Both original track layouts are user-verified and enabled. Server-authoritative multiplayer actions, ability decisions, race scoring, bot turns, and the browser game flow are implemented in memory; persistence and authentication are not.

The current milestone is therefore **playable browser vertical slice with live bots and simulation complete; persistence and authentication next**.

## Delivered structure

```text
apps/
  web/          React, Vite, Tailwind, Framer Motion, Playwright
  server/       Fastify, Socket.IO, Prisma/Redis service boundaries
packages/
  game-engine/  RNG, dice, state factory, movement/ability/rules interfaces
  game-data/    36 racers, card text, track interfaces, constants
  bot-engine/   Bot contract, Easy/Normal bots, and simulation runner
  shared/       Game state, actions, Zod schemas, event names
prisma/         PostgreSQL schema
tests/          Rules, integration, and browser tests
docs/           Required project documentation
```

## Rules-engine foundation

Implemented:

- Versioned `GameState`, player, race, racer, tournament, draft, pending-action, movement, trigger, and modifier contracts.
- Deterministic xoshiro128** test RNG with serializable/restorable state.
- Rejection-sampled dice to avoid modulo bias.
- Initial state factory with mode-specific player-count checks, duplicate-ID checks, scoring-table validation, and defensive copies.
- Central movement service: main/power/track movement, passing, sharing, stopping, warping, swapping, tripping, elimination, exact-finish, and placement scoring.
- Standard, two-player, and three-player double-racer draft engines.
- Standard, two-player, and three-player double-racer turn managers.
- Race scoring, next-race starting-player selection, final scoring, and tied winners.
- Automated four-race tournament simulations for all three modes.
- Easy bot that can only choose from server-provided legal options.
- Normal bot with action priority, seeded draft/racer picks, lead-first ability targeting, and bounded declining of repeated optional activations.
- Live bot seats created with `type: "BOT"` or added by the host before the draft, driven by a per-game runtime that serializes actions and resolves bot draft picks, racer selections, turns, and ability decisions.
- Optional per-action idempotency keys with bounded per-game result caching, replay of the original outcome, and rejection of conflicting reuse.
- Per-game serialization that keeps concurrent games isolated.
- Headless simulation runner that drives full tournaments through the server action pipeline, with per-mode CLI statistics, failing-seed reporting, and a step cap.
- Ability definitions for all 36 racers, trigger priority, optional decisions, loop detection, and structured effects.
- All 36 ability handlers, including copy/reroll/prediction/race-ending interactions.
- Turn-manager and before-race integration for ability phases.
- Server-authoritative action service with pending-decision suspension and deterministic replay.
- Player-facing `GameView` projection and Socket.IO broadcast.
- Playable hot-seat web flow: lobby, draft, racer selection, SVG race board, turn controls, ability prompts, scoring, and final results.

Not implemented:

- Persistence transactions and reconnect recovery.
- Authenticated player identity.
- Bot removal, live bot difficulty selection beyond the API, and bot behavior beyond Normal/Easy heuristics.

## Source verification

The PDF was rendered locally and all 36 cards were transcribed using Ollama `gemma4:12b`. PDF text coordinates were used as a cross-check. All 36 transcriptions are now verified following explicit user rulings.

Resolved rulings:

- Blimp uses +3.
- Cheerleader, Hypnotist, and Party Animal use start-of-turn timing.
- Lovable Loser uses start-of-turn bronze 1-point chip.
- Lackey uses Very Good Sire and Magician uses Flop Flip Poof.
- Twin uses Double Dip.
- Hare excludes the bronze-point alternate.
- Trigger priority is racetrack, current player, then other players clockwise.

No source conflict was silently resolved in code; each ruling is recorded in the audit.

## Database

The Prisma schema includes all specified core models and the requested supporting models. It adds enums, relation integrity, cascade/set-null behavior, uniqueness constraints, active-game/event indexes, session expiration, and privacy-oriented separation.

The schema validates successfully. No migration was applied because Docker/PostgreSQL is unavailable in the authoring environment.

## Verification results

| Check | Result |
|---|---|
| TypeScript typecheck | Pass |
| Vitest | 27 files, 201 tests passed |
| Bot simulation stress | 300 games (`stress`) + 600 games (`verify`) completed, 0 failures |
| Live human-plus-bots integration | Complete tournament passed |
| Prisma validate | Pass when `DATABASE_URL` is set |
| Server build | Pass |
| Web production build | Pass |
| Playwright Chromium desktop/mobile | 8 tests passed |
| Live Fastify health/racer API smoke test | Pass |
| npm audit | 0 known vulnerabilities |

## Security and reliability notes

- Production dice must use a cryptographically secure server-side source; the included seeded RNG is for tests/simulations only.
- Zod validates action envelopes and environment configuration.
- Dependency overrides address vulnerable transitive `ws`, `deepmerge-ts`, and `effect` versions.
- The server does not yet implement authentication, rate limiting, action deduplication, or transactional event persistence; these remain mandatory before multiplayer release.
- `.env` is local and ignored. `.env.example` contains no production secret.

## Known technical debt

- Redis and Prisma clients are service boundaries only; gameplay does not depend on them yet.
- Game state, pending ability decisions, and the action-idempotency cache are in memory and are lost on restart.
- Client-supplied `playerId` values are not authenticated.
- Bots are driven inside the server process; a bot failure is logged and leaves the game waiting for a human action.
- Bot seats cannot be removed after creation and the web setup screen only offers Normal difficulty.
- Ability resolution caps optional chains; an affected chain is truncated at the limit instead of continuing indefinitely.
- Gold/silver scoring values remain unverified; tests and the web app use configurable placeholder tables.

## Recommended next increment

1. Add persistence and authenticated player identity for online play; persist idempotency results with the game state.
2. Add reconnect recovery and server-restart coverage.
3. Add bot removal and difficulty selection in the lobby UI.
4. Transcribe gold/silver scoring chips and enable racer records for release.
