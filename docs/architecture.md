# Architecture

## Status

Playable browser vertical slice with live bots and simulation. The repository, deterministic movement engine, draft engine, standard/double-racer turn manager, race scoring, tournament progression, all 36 ability handlers, both tracks' verified space data, track special-space effects (star/rock/arrow), server-authoritative action execution, ability-decision suspension, the hot-seat web game flow, live bot seats, and the headless simulation runner exist and are tested. Track SVG layout coordinates are verified by explicit user ruling. Authentication, persistence pipelines, and reconnect recovery are not implemented yet. Both tracks are VERIFIED and enabled for play.

## Monorepo boundaries

| Package | Responsibility | Forbidden dependencies |
|---|---|---|
| `apps/web` | React UI, SVG rendering, animation, user input | Authoritative rule decisions |
| `apps/server` | Fastify API, Socket.IO, authentication, rooms, persistence, action validation | Client-trusted state |
| `packages/game-engine` | Deterministic state transitions, movement, triggers, scoring, tournaments | React, browser APIs, Socket.IO, Prisma |
| `packages/game-data` | Stable racer/ability/track definitions and source metadata | Runtime infrastructure |
| `packages/bot-engine` | Bot choices from server-provided legal actions; headless simulation runner | Direct state mutation or hidden information |
| `packages/shared` | Shared TypeScript contracts, Zod schemas, event names | Game-rule side effects |

`game-engine` and `game-data` must remain executable in Node-based tests without a browser or database.

## Authority model

1. A client submits a `GameAction` containing `gameId`, unique `actionId`, `expectedVersion`, type, and payload.
2. The server authenticates the actor and validates the room, game phase, turn, action schema, and version.
3. The rules engine resolves the action and returns the next authoritative state plus domain events.
4. The server persists the state/version and append-only events in one database transaction.
5. The server broadcasts public state and events. Private information is filtered per recipient.
6. Duplicate action IDs return the original outcome and never execute twice.

The browser never decides whether a move, trigger, target, roll, or score is legal.

Bot seats are server-side clients of the same legal-action interface. A per-game
runtime serializes human and bot actions, then repeatedly asks the bot to choose
from the server's legal actions until the next human decision or host-only
phase.

## Determinism and randomness

The engine receives a random-source interface. Production uses cryptographically secure server-side randomness. Tests and simulations use the seeded deterministic source and record its serialized state in snapshots.

A completed race must be reproducible from:

- initial authoritative state;
- ordered action list;
- random seed or recorded random stream;
- rules/data version.

## State and history

`Game.gameState` stores the latest serialized authoritative snapshot and `stateVersion`. `GameSession` stores a recovery snapshot. `GameEvent` is append-only and sequence-numbered per game, with hash chaining for tamper evidence.

Snapshots avoid replaying the full event history during routine reconnects. Events remain the audit history and support reproduction/debugging.

## Rules-engine design

The engine is being built in layers:

1. State factories and state-transition validation.
2. Dice and central movement service.
3 3. Passing, sharing, stopping, tripping, warping, elimination, and finish resolution.
4. Trigger collection and priority resolution.
5. Optional-action prompts and continuation state.
6. Scoring and tournament progression.
7. Declarative ability definitions and independently tested handlers.

All movement types must pass through the central movement service so triggers cannot diverge by source.

## Source-data policy

Stable IDs, not names, drive logic. Racer and track records carry verification status. Unverified content cannot be enabled for ranked or normal play. Local Ollama vision assists card transcription, but ambiguous output is checked against high-resolution card images and PDF text coordinates.

## Deployment shape

Docker Compose supplies PostgreSQL and Redis for development. The web and server processes are separate. Production hosting, backups, monitoring, and migration execution are release-milestone work.
