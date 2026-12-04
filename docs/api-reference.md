# API Reference

## Current endpoints

Base URL in development: `http://localhost:3001`.

| Method | Path | Status | Description |
|---|---|---|---|
| GET | `/api/health` | Implemented | Process health and timestamp |
| GET | `/api/racers` | Implemented | Stable 36-racer registry and verification summary |
| GET | `/api/racers/:id` | Implemented | One racer by stable ID |
| GET | `/api/tracks` | Implemented | Track metadata; both layouts verified and enabled |
| GET | `/api/rules` | Placeholder | Links to rules/audit documents |
| POST | `/api/games` | Implemented | Create an in-memory game, optionally with bot seats |
| GET | `/api/games` | Implemented | List in-memory games |
| GET | `/api/games/:id` | Implemented | Game view: version, phase, players, draft, race, tournament, and pending actions |
| POST | `/api/games/:id/join` | Implemented | Join a game before the draft |
| POST | `/api/games/:id/bots` | Implemented | Host adds a bot seat before the draft |
| GET | `/api/games/:id/legal-actions?playerId=` | Implemented | Legal actions for one player |
| POST | `/api/games/:id/actions` | Implemented | Apply a game action |

All request inputs use Zod validation.

### Creating a game with bots

Each entry in `players` may set `type: "HUMAN" | "BOT"` and, for bots,
`botDifficulty: "EASY" | "NORMAL" | "HARD" | "EXPERT"`. Bot seats start ready
and are driven by the server through the same legal-action pipeline as humans.
The first player remains the host and should normally be human.

```json
{
  "players": [
    { "id": "player-1", "name": "Maya", "type": "HUMAN" },
    { "id": "player-2", "name": "Bot 2", "type": "BOT", "botDifficulty": "NORMAL" },
    { "id": "player-3", "name": "Bot 3", "type": "BOT", "botDifficulty": "NORMAL" }
  ],
  "mode": "STANDARD",
  "trackSequence": ["mild_mile", "wild_wilds", "mild_mile", "wild_wilds"],
  "scoringTable": [5, 3, 2, 1],
  "seed": "room-seed"
}
```

The host can also add a bot to an existing lobby:

```json
POST /api/games/:id/bots
{
  "requesterId": "player-1",
  "name": "Botty",
  "difficulty": "NORMAL"
}
```

Only the host may add bots, only before the draft starts, and the mode's player
limit still applies. Bot actions (draft picks, racer selection, turns, and
ability decisions) are resolved before the response is returned, so the next
response already reflects all bot activity up to the next human decision.

## Game view

`GET /api/games/:id` and every action response return the same player-facing
projection:

```ts
interface GameView {
  gameId: string;
  version: number;
  phase: GamePhase;
  players: PlayerState[];
  currentRace: RaceState | null;
  currentTurnPlayerId: string | null;
  pendingActions: PendingAction[];
  draft: DraftState | null;
  tournament: TournamentState;
  settings: GameSettings;
}
```

Internal RNG state and event sequence are not exposed. The web client refreshes
this view and the legal-action list after every action, and polls periodically
for changes from other clients.

## Game actions

```ts
interface GameActionRequest {
  type: string;
  playerId: string;
  payload: Record<string, unknown>;
  expectedVersion?: number;
  actionId?: string;
}
```

When `expectedVersion` is supplied, the server rejects the action if it no
longer matches the authoritative state version. `playerId` is currently
client-supplied and is not authenticated; see the security limitations below.

`actionId` is an optional client-generated idempotency key. Retrying the same
action (same player, type, and payload) returns the original result without
executing it twice; reusing the key for a different action is rejected. The
server keeps a bounded per-game cache, and keys are scoped per game. The web
client generates a fresh key for every request.

Implemented action types:

- `GAME:JOIN`
- `GAME:READY_UP`
- `GAME:START_DRAFT`
- `GAME:DRAFT_PICK`
- `GAME:SELECT_RACER`
- `GAME:ROLL_DIE`
- `GAME:MOVE_RACER`
- `GAME:ABILITY_DECISION`
- `GAME:END_TURN`
- `GAME:COMPLETE_RACE`
- `GAME:NEXT_RACE`
- `GAME:FINALIZE`

### Ability decisions

An action that reaches an unanswered ability prompt suspends without advancing
the game. The response contains a `pendingActions` entry such as:

```json
{
  "id": "event:decision",
  "type": "ABILITY_DECISION",
  "playerId": "player-a",
  "optional": true,
  "abilityId": "hypnotist_hssssst",
  "prompt": "Activate Hssssst?",
  "parameters": {
    "triggerId": "event:trigger:racer:hypnotist_hssssst",
    "kind": "ABILITY_ACTIVATION"
  }
}
```

Answer an activation prompt with:

```json
{
  "type": "GAME:ABILITY_DECISION",
  "playerId": "player-a",
  "payload": {
    "triggerId": "event:trigger:racer:hypnotist_hssssst",
    "activate": true
  }
}
```

If the ability needs a target, the server returns a second pending action with
`kind: "ABILITY_CHOICE"`, an `options` array, and a `parameterName`. Answer it
with `choice` instead of `activate`:

```json
{
  "type": "GAME:ABILITY_DECISION",
  "playerId": "player-a",
  "payload": {
    "triggerId": "event:trigger:racer:hypnotist_hssssst",
    "choice": "game:race:1:player-b:nobody"
  }
}
```

While a decision is pending, no other action is accepted for that game, and only
the owning player sees a legal `GAME:ABILITY_DECISION` action.

## WebSocket contract

The event-name constants live in `packages/shared/src/events/index.ts`.

Implemented client events:

- `game:join` — join a game room
- `game:legal-actions` — request legal actions for a player
- `game:action` — apply an action using the same payload as the REST endpoint
- `game:request-state` — request the full game state

Implemented server events:

- `room:updated`
- `game:state-changed` — version, phase, race, turn player, pending actions, players

## Security and persistence limitations

- There is no authentication yet. `playerId` is client-supplied, so the server
  cannot prevent one client from acting as another.
- Idempotency results are cached in memory only; a server restart clears the
  cache, so a retry after restart may execute again.
- Game state is stored in memory and is lost when the server restarts.
- Race scoring, next-race setup, and tournament finalization are restricted to the
  host.

## Planned endpoints

### Authentication

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Rooms and history

- `POST /api/games/:id/leave`
- `POST /api/games/:id/start`
- `DELETE /api/games/:id/bots/:botId`
- `GET /api/games/:id/history`
- `GET /api/users/:id/statistics`
- `GET /api/users/:id/games`