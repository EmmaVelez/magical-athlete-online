# Technical Implementation Report

Date: 2026-12-03  
Milestone: Project foundation and rules-engine contracts

## Executive summary

The repository now has a working TypeScript monorepo, a deterministic headless rules engine, a complete 36-entry stable racer registry, all 36 implemented ability handlers, a Prisma/PostgreSQL schema, a Fastify API, a React web shell, and a source-transcription audit. Complete standard, two-player, and three-player double-racer tournaments can run without a browser. Original track geometry and multiplayer game actions are not enabled.

The first milestone is therefore **core rules and ability engine complete, tracks and multiplayer not started**.

## Delivered structure

```text
apps/
  web/          React, Vite, Tailwind, Framer Motion, Playwright
  server/       Fastify, Socket.IO, Prisma/Redis service boundaries
packages/
  game-engine/  RNG, dice, state factory, movement/ability/rules interfaces
  game-data/    36 racers, card text, track interfaces, constants
  bot-engine/   Bot contract and legal-choice Easy bot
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
- Ability definitions for all 36 racers, trigger priority, optional decisions, loop detection, and structured effects.
- All 36 ability handlers, including copy/reroll/prediction/race-ending interactions.
- Turn-manager and before-race integration for ability phases.

Not implemented:

- Original track geometry and track special spaces.
- Server-authoritative multiplayer action execution and player-facing ability prompts.
- Persistence transactions and reconnect recovery.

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
| Vitest | 16 files, 72 tests passed |
| Prisma validate | Pass |
| Server build | Pass |
| Web production build | Pass |
| Playwright Chromium desktop/mobile | 4 tests passed |
| Live Fastify health/racer API smoke test | Pass |
| npm audit | 0 known vulnerabilities |

## Security and reliability notes

- Production dice must use a cryptographically secure server-side source; the included seeded RNG is for tests/simulations only.
- Zod validates action envelopes and environment configuration.
- Dependency overrides address vulnerable transitive `ws`, `deepmerge-ts`, and `effect` versions.
- The server does not yet implement authentication, rate limiting, action deduplication, or transactional event persistence; these remain mandatory before multiplayer release.
- `.env` is local and ignored. `.env.example` contains no production secret.

## Known technical debt

- Server `tsc` output is not yet a self-contained production bundle. Add a bundling step and verify workspace imports before deployment.
- Redis and Prisma clients are service boundaries only; gameplay does not depend on them yet.
- Socket.IO currently reports not-implemented for state requests rather than pretending to support multiplayer.
- The simulation CLI intentionally exits unsuccessfully until real games can run.
- Track and scoring data remain disabled pending source transcription.

## Recommended next increment

1. Implement trigger collection, priority resolution, optional prompts, and loop detection.
2. Add simple verified ability handlers first, then complex copy/reroll/loop interactions.
3. Add every required ability interaction regression test.
4. Transcribe track geometry and scoring chips when those milestones are reached.
