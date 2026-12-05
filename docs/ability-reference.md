# Ability Reference

## Implementation status

All 36 official racer ability handlers are implemented, registered, and covered by automated activation, non-activation, and interaction tests. All 262 implemented custom fan racers add 371 ability definitions, covered by `packages/game-engine/src/abilities/custom.test.ts`. Player-facing ability prompts and server-authoritative multiplayer action execution are implemented. Racer records remain `enabled: false` until scoring-chip values are verified and persistence is ready.

Current source gate:

- 36 / 36 official card transcriptions verified after explicit user rulings;
- 36 / 36 official ability handlers implemented and tested;
- 262 / 262 custom fan cards (pages 1–30) implemented and tested;
- 0 racers enabled for release; the development web slice drafts every verified racer.

The executable contract is in `packages/game-engine/src/abilities/types.ts`:

- declarative `AbilityDefinition` data;
- centrally registered TypeScript handlers;
- explicit timing and trigger names;
- optional/mandatory behavior;
- structured effects interpreted by the rules engine;
- no `eval`, database-provided JavaScript, or generated executable code.

## Handler requirements

Every handler must have:

1. activation test;
2. non-activation test;
3. interaction test;
4. edge-case test;
5. regression test;
6. AI target/decision guidance;
7. source reference and verification status.

## Central handlers

The engine centralizes movement, warping, swapping, tripping, elimination, point awards, main-move modifiers, skips, extra turns, next-player overrides, temporary data, and race-ending effects. Ability handlers return structured effects; they never mutate state directly.

Handler groups include passing/sharing powers, start-of-turn powers, roll and reroll powers, movement modifiers, before-race copying (Egg and Twin), Copycat lead copying, Genius prediction, Magician rerolls, Leaptoad space skipping, Stickler exact finishes, Mastermind's first-turn race prediction, custom battles, board/player counters, ownership swaps, turn skips, and Cultist/Cthulhu finish rules.

## Source cautions

- Alchemist and Baba Yaga card associations were confirmed by the local vision pass and both handlers are implemented.
- Blimp uses the user-selected +3 modifier.
- Cheerleader, Hypnotist, and Party Animal use user-selected start-of-turn timing.
- Lovable Loser uses user-selected start-of-turn bronze 1-point chip.
- Lackey uses Very Good Sire and Magician uses Flop Flip Poof per the user's PDF-layout ruling.
- Twin uses the user-selected Double Dip card.
- Hare uses the user-selected no-bronze-point version.
- Copycat never copies before-race powers and yields to the copied racer's ability on conflict.
- Egg retains its own token and still receives applicable before-race powers.
- Sisyphus can continue losing points on later sixes while it has points.

See `docs/racer-transcription-audit.md` for the per-card release gate and `docs/game-rules.md` for shared timing/movement rules.
