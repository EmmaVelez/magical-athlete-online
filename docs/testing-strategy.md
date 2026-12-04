# Testing Strategy

## Principles

Tests are a release requirement. Rules tests run without React, Socket.IO, PostgreSQL, Redis, or a browser. Every accepted action must be reproducible from state, action, and random stream.

## Layers

### Unit tests (Vitest)

- state factories and invariants;
- seeded RNG snapshots and unbiased dice bounds;
- standard, two-player, and three-player double-racer drafts;
- standard and double-racer turn progression;
- complete four-race tournament simulations for all modes;
- draft/turn/race/tournament state machines;
- movement, passing, sharing, stopping, warping, tripping, elimination, and finish rules;
- scoring and variants;
- each ability handler and interaction;
- loop detection, bounded resolution, and legitimate repeated interactions;
- NormalBot drafts, race selection, action priority, and ability targeting;
- Zod action schemas.

### Integration tests

- Fastify route injection;
- action validation, deduplication, and stale versions;
- transactional state/event persistence;
- snapshot recovery and server restart;
- room authorization and private-state filtering;
- full bot tournaments across modes, determinism, Easy/Normal bots, and loop regressions;
- live human-plus-bots games where the server resolves bot draft picks, racer selections, turns, and ability decisions;
- host-only bot-seat authorization and phase checks;
- idempotent action retries, conflicting action-ID reuse, and per-game scoping;
- concurrent games remaining isolated while actions execute.

### Browser tests (Playwright)

- desktop Chromium and mobile Chromium projects;
- lobby/draft/race controls;
- SVG track rendering and responsive layout;
- reconnect and action-required flows;
- accessibility smoke checks.

### Multiplayer matrix

2, 3, 4, 5, and 6 players; humans with bots; multiple bots; simultaneous games; disconnect/reconnect; duplicate actions; stale versions.

## Required interaction regressions

Banana + Duelist; Banana + Hypnotist; Gunk + Lackey; Coach + Legs; Copycat + Huge Baby; Scoocher + Dicemonger; Scoocher + Leaptoad; Scoocher + Suckerfish; Huge Baby displacement; Duelist near finish; Stickler overshoot; Sisyphus repeated sixes.

## Simulation runner

The bot-only runner supports thousands of complete games and reports:

- completion and race-completion rates;
- duration;
- ability activation counts;
- infinite-loop and illegal-action incidents;
- failing seeds for exact replay.

The runner uses the real `GameService` and legal-action interface. Optional
activation chains are bounded so mutually re-triggering abilities end the chain
rather than hanging; the cap is covered by regression tests using seeds that
previously looped. Unit tests cover NormalBot decisions, and integration tests
cover standard, two-player, double-racer, determinism, and Easy-bot games.

## Current baseline

As of 2026-12-04:

- 27 Vitest files / 201 tests pass;
- 8 Playwright tests pass across desktop and mobile Chromium, including a human-plus-bots game;
- 900 simulated tournaments (300 `stress` + 600 `verify` seeds) complete with zero failures;
- typecheck, Prisma validation, server build, and web build pass;
- `npm audit` reports 0 known vulnerabilities.

## Commands

```powershell
npm test
npm run test:watch
npm run test:e2e
npm run typecheck
npm run db:validate
```

Playwright requires a one-time `npx playwright install`.
