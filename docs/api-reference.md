# API Reference

## Current foundation endpoints

Base URL in development: `http://localhost:3001`.

| Method | Path | Status | Description |
|---|---|---|---|
| GET | `/api/health` | Implemented | Process health and timestamp |
| GET | `/api/racers` | Implemented | Stable 36-racer registry and verification summary |
| GET | `/api/racers/:id` | Implemented | One racer by stable ID |
| GET | `/api/tracks` | Implemented | Track metadata; geometry remains disabled until verified |
| GET | `/api/rules` | Placeholder | Links to rules/audit documents |

All future request inputs use Zod validation.

## Planned REST endpoints

### Authentication

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Games and rooms

- `POST /api/games`
- `GET /api/games`
- `GET /api/games/:id`
- `POST /api/games/:id/join`
- `POST /api/games/:id/leave`
- `POST /api/games/:id/start`
- `POST /api/games/:id/bots`
- `DELETE /api/games/:id/bots/:botId`

### History

- `GET /api/games/:id/history`
- `GET /api/users/:id/statistics`
- `GET /api/users/:id/games`

## WebSocket contract

The event-name constants live in `packages/shared/src/events/index.ts`.

Client events include room join/ready/chat, draft and race selection, roll/reroll/move, ability activation/decline/target selection, duel roll, prediction, reconnect, and state request.

Server events include room updates, state snapshots, dice/movement/ability/trip/elimination/finish events, race/tournament completion, action-required prompts, disconnect/reconnect notices, and errors.

### Action envelope

```ts
interface GameAction {
  gameId: string;
  actionId: string;
  expectedVersion: number;
  type: string;
  payload: Record<string, unknown>;
}
```

The server rejects stale versions and deduplicates action IDs. Bots submit this same envelope; they do not call state mutators directly.

## Current socket behavior

The foundation gateway accepts connections and reports that authoritative multiplayer state is not implemented. It must not be treated as a playable multiplayer server.
