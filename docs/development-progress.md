# Development Progress

Last updated: 2026-12-04

## Current milestone

**Playable browser vertical slice with bots.** A hot-seat tournament can be created and played from the web app: lobby, draft, racer selection, race board, rolls, movement, ability decisions, race scoring, next race, and final scoring. The server remains authoritative for every action. Players can mark seats as Normal bots in the setup screen, or the host can add a bot seat through the API; the server drives those seats through the same legal-action pipeline. A headless simulation runner also plays full four-race tournaments for all three modes.

## Completed

### Rules engine

- Versioned `GameState` with players, tournament, draft, race, racer, pending-action, movement, trigger, and modifier contracts.
- Deterministic xoshiro128** RNG with serializable/restorable state and bias-free d6 rolls.
- Central movement engine: main/power/track movement, passing, sharing, stopping, warping, swapping, tripping, elimination, exact-finish, and placement scoring.
- Standard, two-player, and three-player double-racer drafts and turn managers.
- Race completion, next-race starting-player selection, final scoring, and tied winners.
- Four-race tournament simulations for all three modes.
- All 36 ability handlers with trigger priority, optional decisions, loop detection, and structured effects.
- Bounded ability resolution: per-ability activation caps and a decision-chain limit stop mutually re-triggering abilities (for example Suckerfish/Scoocher and Huge Baby/Scoocher) without hanging a game.
- Actor-only abilities (for example Legs' Jog) are filtered out of other racers' trigger events, so players are not prompted to activate them during another player's turn.
- Before-race, start-of-turn, before-move, roll, movement-result, and turn-ended ability integration.
- Track special spaces: star awards a bronze 1-point chip, rock trips the racer, arrow chains a separate track move.
- Both original track layouts and space data verified by explicit user rulings and enabled.

### Server

- Server-authoritative `GameService` with a legal-action interface shared by humans and bots.
- Lifecycle actions: create, join, ready up, start draft, draft pick, select racer, roll die, move racer, end turn, complete and score race, next race, finalize tournament.
- Ability decisions suspend an action and resume deterministically from a checkpoint; activation and target-choice prompts are exposed through `state.pendingActions` and the legal-action API.
- Host bot-seat creation (`POST /api/games/:id/bots`) and a per-game `GameRuntime` that serializes human actions with server-driven bot chains.
- Optional `actionId` idempotency: retries return the original result, conflicting reuse is rejected, and caches are scoped per game with a bounded size.
- Per-game runtime locks keep concurrent games isolated while actions execute.
- Turn-actor checks, legal turn-action checks, host checks for scoring/progression, and optional `expectedVersion` stale-action rejection.
- Fastify routes: `POST /api/games`, `POST /api/games/:id/join`, `POST /api/games/:id/actions`, `GET /api/games/:id/legal-actions`, `GET /api/games/:id`.
- Socket.IO handlers broadcast the player-facing game view for `game:join`, `game:action`, and `game:request-state`.
- Shared `GameView` projection excludes internal RNG state.

### Web

- Playable home screen with mode selection, player names, and tournament creation.
- Draft screen with the revealed racer pool and per-player teams.
- Race-preparation screen for choosing unused racers.
- SVG race board for both verified tracks with space types, arrows, stars, rocks, and stacked racer tokens.
- Turn controls for roll, move, and end turn.
- Ability prompt UI for activation/decline and target/option choices.
- Bot seat toggles in game setup, bot badges in the score strip/standings, and automatic server-driven bot turns.
- Race-complete, next-race, final-scoring, and tournament-complete screens.
- Live standings, score strip, manual refresh, and background polling.
- Preserved searchable 36-racer registry on the home screen.

### Bots and simulation

- Shared `LegalAction` contract in `packages/shared`, consumed by the server, web, and bots.
- Easy bot that only chooses from server-provided legal actions.
- Normal bot with action priority, seeded draft/racer picks, lead-first ability targeting, and a bounded policy for declining repeated optional activations.
- `runSimulation` drives full games through `GameService`, resolving acting players, ability decisions, payloads, and a step cap while returning a completion result and trace.
- `npm run sim` CLI (`apps/server/src/simulation/cli.ts`) runs `standard`, `two-player`, `three-player-double`, or `all` for configurable games/seeds with Normal or Easy bots and reports per-mode statistics plus failing seeds.
- Live bot seats: create a game with `type: "BOT"` players or `POST /api/games/:id/bots`; `GameRuntime` serializes game actions and drives all bot draft picks, racer selection, turns, and ability decisions before returning the next state.
- 900-game stress verification (300 `stress` + 600 `verify` seeds) completed with zero failures and four races per game.

### Data and tooling

- Stable 36-racer registry and normalized card text.
- Local Ollama `gemma4:12b` vision transcription pass over all 36 card images with explicit user rulings for every conflict.
- PostgreSQL Prisma schema covering identity, games, players, racers, races, instances, events, sessions, statistics, invitations, chat, preferences, and audit logs.
- Docker Compose definitions for PostgreSQL and Redis.
- Required documentation set, racer transcription audit, track transcription audit, and technical implementation report.

## Verification

- `npm run typecheck`: passed.
- `npm test`: 27 test files, 205 tests passed.
- `npm run build`: server and web production builds passed.
- `npm run test:e2e`: 8 Playwright tests passed across Chromium desktop and Pixel 7 mobile, including a human-plus-bots game.
- `npm run sim -- --games 100 --mode all`: 300/300 games completed; `--games 200 --seed verify`: 600/600 games completed.
- `npm run db:validate`: Prisma schema valid when `DATABASE_URL` is set; without an `.env` the CLI reports the missing variable.
- `npm audit`: 0 known vulnerabilities after dependency overrides.
- Full HTTP tournament integration test: create → ready → draft → racer selection → four races → final scoring, including ability decisions, reaches `GAME_COMPLETE`.

## Source-transcription status

- 36 / 36 card transcriptions verified after explicit user rulings.
- Blimp uses +3; Cheerleader, Hypnotist, and Party Animal use start-of-turn timing.
- Lovable Loser uses start-of-turn bronze 1-point chip; Hare excludes the bronze-point alternate.
- Lackey uses Very Good Sire and Magician uses Flop Flip Poof per the user's PDF-layout ruling.
- Twin uses Double Dip per the user's ruling.
- Trigger priority: racetrack, current player, other players clockwise.
- 36 / 36 ability handlers implemented and tested.
- The registry release flag (`enabled`) remains false for every racer pending scoring-chip verification; the development web slice drafts every verified racer.

## Outstanding

- Transcribe and verify scoring chip values, then enable racer records for release.
- Add authentication and authenticated player identity; `playerId` is still client-supplied.
- Add persistence transactions, snapshots, and reconnect recovery.
- Persist the action-idempotency cache so retries remain safe across restarts.
- Add bot removal and difficulty selection beyond Normal in the web setup screen.
- Expand automated coverage for server restart and reconnect flows.
- Configure production deployment, monitoring, and backups.

## Known limitations and decisions

- Game state and pending ability decisions are stored in memory and are lost on server restart.
- There is no authentication yet, so one client can act as another player. This is acceptable for local hot-seat play only.
- Gold/silver scoring values are not yet transcribed from chip images. The app uses a configurable placeholder scoring table.
- The web setup screen marks bot seats as Normal bots; Easy is available through the API and simulation CLI.
- Bot seats cannot be removed after creation, and adding a bot is restricted to the pre-draft lobby.
- Action idempotency keys are held in memory and are lost on server restart.
- Ability resolution is deliberately bounded to stop re-trigger loops; such games finish but the affected chain is truncated at the cap.
- Docker, PostgreSQL, Redis, and `pdftotext` are not installed in the authoring environment; Compose and the Prisma schema are provided but no database migration has run.
- The raw PDF text layer contains duplicate/alternate card text and is not treated as authoritative by itself.