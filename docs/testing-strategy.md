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
- loop detection and legitimate repeated interactions;
- Zod action schemas.

### Integration tests

- Fastify route injection;
- action validation, deduplication, and stale versions;
- transactional state/event persistence;
- snapshot recovery and server restart;
- room authorization and private-state filtering.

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

The future bot-only runner must support thousands of complete games and report:

- completion and race-completion rates;
- duration;
- ability activation counts;
- infinite-loop and illegal-action incidents;
- racer win frequency.

Every failure must record its seed and event history for exact replay. The current CLI intentionally exits unsuccessfully rather than reporting fake simulation results.

## Current baseline

As of 2026-12-03:

- 16 Vitest files / 72 tests pass;
- 4 Playwright tests pass across desktop and mobile Chromium;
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
