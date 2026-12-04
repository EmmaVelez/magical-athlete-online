# Development Progress

Last updated: 2026-12-03

## Current milestone

Headless core rules engine. Complete standard, two-player, and three-player double-racer tournaments can run through automated tests without a browser. Abilities, original track geometry, multiplayer, and production persistence remain separate milestones.

## Completed in this increment

- npm-workspace monorepo with strict TypeScript.
- React/Vite/Tailwind/Framer Motion web shell and responsive racer registry.
- Fastify server with health, racer, track, and rules endpoints.
- Socket.IO gateway placeholder with explicit not-implemented behavior.
- PostgreSQL Prisma schema covering identity, games, players, racers, races, instances, events, sessions, statistics, invitations, chat, preferences, and audit logs.
- Docker Compose definitions for PostgreSQL and Redis.
- Shared game-state, movement, action, event, draft, and ability contracts.
- Stable 36-racer registry and normalized card-text data.
- Local Ollama `gemma4:12b` vision transcription pass over all 36 card images.
- Explicit user rulings for every card edition/association conflict.
- Deterministic test RNG with snapshot restoration and unbiased d6.
- Central movement engine: main/power/track movement, passing, sharing, stopping, warping, swapping, tripping, elimination, exact-finish option, and placement scoring.
- Draft engine: standard snake drafts, two-player ABBAABBA with swapped second round, and four rotating three-player double-racer drafts.
- Race setup and racer selection for all three modes.
- Turn manager: standard turns, three-player double-racer turns, and two-player first-one/later-both turns.
- Race completion, next-race starting-player selection, final scoring, and tied winners.
- Automated four-race tournament simulations for all three modes.
- Easy bot legal-choice interface (random selection only).
- Vitest unit/integration tests and Playwright desktop/mobile smoke tests.
- Required documentation set, racer transcription audit, and technical implementation report.

## Verification completed

- `npm run typecheck`: passed.
- `npm test`: 16 test files, 72 tests passed.
- `npm run db:validate`: Prisma schema valid.
- `npm run build`: server and web builds passed.
- `npm run test:e2e`: 4 Playwright tests passed (Chromium desktop and mobile).
- `npm audit`: 0 known vulnerabilities after dependency overrides.
- Live Fastify smoke check: `/api/health` and `/api/racers` responded successfully.

## Source-transcription status

- 36 / 36 card transcriptions verified after explicit user rulings.
- Blimp uses +3; Cheerleader, Hypnotist, and Party Animal use start-of-turn timing.
- Lovable Loser uses start-of-turn bronze 1-point chip; Hare excludes the bronze-point alternate.
- Lackey uses Very Good Sire and Magician uses Flop Flip Poof per the user's PDF-layout ruling.
- Twin uses Double Dip per the user's ruling.
- Trigger priority: racetrack, current player, other players clockwise.
- 0 / 36 abilities implemented or enabled.

## In progress

- Ability definitions for all 36 racers with verified card text.
- Ability engine with trigger collection, priority resolution, optional decisions, loop detection, structured effects, and movement-event emission.
- All 36 ability handlers implemented and centrally registered.
- Turn-manager integration for start-of-turn, before-move, roll, movement-result, and turn-ended ability phases.
- Before-race resolution for Egg and Twin during racer selection.
- Interaction coverage for Banana/Duelist, Banana/Hypnotist, Gunk/Lackey, Coach/Legs, Copycat/Huge Baby, Scoocher/Dicemonger, Scoocher/Leaptoad, Scoocher/Suckerfish, Duelist near the finish, Stickler overshoot, and Sisyphus repeated sixes.
- Vitest unit/integration tests and Playwright desktop/mobile smoke tests.
- Required documentation set, racer transcription audit, and technical implementation report.

## Verification completed

- `npm run typecheck`: passed.
- `npm test`: 19 test files, 146 tests passed.
- `npm run db:validate`: Prisma schema valid.
- `npm run build`: server and web builds passed.
- `npm run test:e2e`: 4 Playwright tests passed (Chromium desktop and mobile).
- `npm audit`: 0 known vulnerabilities after dependency overrides.
- Live Fastify smoke check: `/api/health` and `/api/racers` responded successfully.

## Source-transcription status

- 36 / 36 card transcriptions verified after explicit user rulings.
- Blimp uses +3; Cheerleader, Hypnotist, and Party Animal use start-of-turn timing.
- Lovable Loser uses start-of-turn bronze 1-point chip; Hare excludes the bronze-point alternate.
- Lackey uses Very Good Sire and Magician uses Flop Flip Poof per the user's PDF-layout ruling.
- Twin uses Double Dip per the user's ruling.
- Trigger priority: racetrack, current player, other players clockwise.
- 36 / 36 ability handlers implemented and tested; 0 / 36 racers enabled for player-facing play.

## In progress

- Documentation and final verification after the ability engine increment.
- Track special spaces and original track geometry transcription.

## Outstanding

- Transcribe/verify both original track layouts and scoring chips, then enable racer records.
- Implement track special spaces.
- Implement authentication, rooms, multiplayer actions, persistence transactions, snapshots, and reconnect.
- Implement Normal bot and bot-only simulation runner.
- Wire ability decisions into player-facing prompts and server action handling.
- Run concurrent-game, server-restart, desktop, and mobile test suites.
- Configure production deployment, monitoring, and backups.

## Completed in this increment

- Server-authoritative multiplayer action execution: `GameService` manages in-memory game states with a legal-action interface shared by humans and bots.
- Game lifecycle actions: create, join, ready up, start draft, draft pick, select racer, roll die, move racer, end turn, next race, finalize tournament.
- REST API routes: `POST /api/games`, `POST /api/games/:id/join`, `POST /api/games/:id/actions`, `GET /api/games/:id/legal-actions`, `GET /api/games/:id`.
- Socket.IO handlers: `game:join`, `game:legal-actions`, `game:action`, `game:request-state` with real-time `game:state-changed` broadcasts.
- 11 GameService tests covering the full game lifecycle from lobby to race preparation.
- Track special-space effects implemented: star awards a bronze 1-point chip, rock trips the racer, arrow chains a separate track move.
- Track space data verified for both tracks: 30 spaces, second corner at 15, Wild Wilds stars/rocks/arrows at user-specified positions.

## Known limitations and decisions

- Docker, PostgreSQL, Redis, and `pdftotext` are not installed in the authoring environment; Compose and Prisma schema are provided but no database migration has run.
- The PDF model cannot be read directly by the hosted assistant, so local rendering/extraction and local Ollama vision are used.
- The raw PDF text layer contains duplicate/alternate card text. It is not treated as authoritative by itself.
- All card source conflicts have explicit user rulings; all 36 ability handlers are implemented and tested.
- Both track space sets are user-verified: 30 spaces, second corner at 15, and Wild Wilds specials on stars 1/13, rocks 5/17/26, and arrows 7/11/16/23/24.
- Track SVG geometry coordinates are transcribed (approximate) and both tracks are enabled for play.
- Gold/silver scoring values are not yet transcribed from chip images. Tests use configurable placeholder scoring tables.
- `npm run sim` intentionally fails with an explanatory message until the bot simulation runner is connected to the headless engine.
- The production server build currently emits JavaScript that references workspace source packages; a bundled production artifact should be added before deployment.
- Player-facing ability prompts and Normal bot implementation are pending.

## Next milestone

Transcribe and verify the SVG track layouts and gold/silver scoring, enable the racer registry, implement Normal bots and player-facing ability prompts, and connect persistence and reconnect recovery.