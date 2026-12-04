# Database Schema

PostgreSQL with Prisma. Source of truth: `prisma/schema.prisma`.

## Design separation

- **Permanent identity:** `User`, `AuthSession`, `AccountPreference`, `PlayerStatistics`.
- **Game configuration:** `Game`, `GamePlayer`, `RoomInvitation`, `BotDifficultySetting`.
- **Reusable content:** `Racer` (stable string ID, ability data, source/artwork metadata).
- **Active state:** `Game.gameState`, `Game.stateVersion`, `GameSession.snapshot`.
- **Race records:** `Race`, `PlayerRacer`, `RacerInstance`.
- **History/audit:** append-only `GameEvent`, `CompletedGameSummary`, `ChatMessage`, `AuditLog`.

## Important invariants

- Room codes and usernames are unique.
- `(gameId, seatPosition)` is unique.
- `(gameId, sequence)` is unique for events.
- `(gameId, raceNumber)` is unique.
- `(gamePlayerId, racerId)` prevents duplicate drafted racers.
- `(raceId, gamePlayerId, racerId)` prevents duplicate racer instances in a race.
- `RacerInstance` is distinct from reusable `Racer` definitions.
- `GameEvent` rows are append-only; corrections are new events.
- State version increments on every accepted action.
- State and events are written in the same transaction.

## Indexes

Indexes cover active games by status/creation, room lookup, game events by game/sequence and creation, race positions, active player racers, session expiration, chat history, and audit lookup.

## Privacy

Public broadcasts must be projections of authoritative state. Password hashes, auth token hashes, email addresses, private selections, and future random outcomes are never included in public game-state payloads.

## Migrations

No migration has been applied in the authoring environment because Docker/PostgreSQL is unavailable. Run:

```powershell
docker compose up -d
npm run db:generate
npm run db:migrate
```

Use reviewed migrations for shared or production environments; do not use `prisma db push` as a substitute for migration history.
