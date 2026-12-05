# Custom Fan Racers

Source: `magicalAthleteRacers.pdf` (pages 1–10).

The fan expansion contains 90 cards across the two supplied batches. **85 are
new**; five would duplicate a racer that is already in the pool and are omitted:

- Baba Yaga (pages 1–5) duplicates the official Baba Yaga;
- Centaur, Cheerleader, and Coach (pages 6–10) repeat official racers;
- Cheetah (pages 6–10) repeats the official Second Wind racer.

## Current status

- Card names, categories, summaries, and full card text are recorded in
  `packages/game-data/src/racers/custom.ts`.
- All 85 racers (pages 1–10) are implemented through 119 ability definitions in
  `packages/game-data/src/abilities/custom-definitions.ts` and the handlers in
  `packages/game-engine/src/abilities/handlers/custom.ts`.
- Custom racers join the draft only when the game is created with
  `customRacersEnabled: true` (the “Include custom fan cards” checkbox on the
  game-creation screen). Otherwise the draft pool remains the 36 official
  racers.
- Racer records remain `enabled: false`, matching the official racer rollout
  policy until scoring-chip values and persistence are verified.

## Third supplied batch (27 cards)

A third fan batch was supplied as three card sheets (`custom-racer-sheets.pdf`,
sheets 1–3). It is stored separately in
`packages/game-data/src/racers/alt-custom.ts` so the three reprinted names
(Cupid, Bride, Caterpillar) can coexist with the earlier fan versions.

- **24 cards are implemented** through
  `packages/game-data/src/abilities/alt-custom-definitions.ts` and
  `packages/game-engine/src/abilities/handlers/alt-custom.ts`.
- **3 cards are catalogued but blocked from the draft** because they need data
  the engine does not have yet:
  - **Agent F** — hidden roll plus another player calling out a lie.
  - **Dust Bunnies** — track-space colours are not transcribed.
  - **Princess** — carrying, point-chip payment/refund, and the carried
    second-place finish need a multi-player interaction model.
- Spaceman is implemented as a per-racer reversed direction (starts on the
  Finish, wins at Start) rather than reversing the whole race.
- Burger & Pizza fields a second racer token and gets a second activation each
  turn; the second token does not consume the race-selection quota.
- Groom automatically keeps the best result from the allowed rerolls.
- Totoro only observes Main Move rolls and rerolls; other ability rolls are not
  emitted as events.
- Tim Reaper's −2 penalty is applied to Main Move rolls.
- Cupid auto-picks the second racer and the UI can choose the first; the pair is
  held within 2 spaces by the movement engine until Cupid's next turn.
- Uncle Jester rotates racer ownership in turn order (the physical “pass to the
  right” direction follows the seating order used by the game).

## Marked spaces

User ruling 2026-12-04:

> These are the divisible by 5 and 10 spaces that were actually written on the
> board (so spaces 5, 10, 15, 20, etc). So when something says “Marked Space:”
> it means when you end your move on a marked space do that effect.

For the current tracks, a marked space is any space index that is a multiple of
5. A marked-space ability triggers when a racer ends its move on that space.
Movement cards and forced movement therefore trigger marked spaces too.

## Interpretations for mechanics the base game does not model

The fan cards use several concepts that have no official equivalent. The
implementation uses these consistent interpretations:

- **Board counters.** Air, aura, food, and Blob counters are stored on the race
  state. Food collected by a player is kept in `PlayerState.counters.food` so it
  can carry between races, as the Baker and Bear cards require.
- **Points.** “Gain/lose a point” adjusts the player's tournament score
  (`AWARD_POINTS` / `REMOVE_POINTS`). Scores never fall below zero.
- **Start positions.** Start-position cards resolve during `BEFORE_RACE`, after
  every racer has been selected. A card that says “if they are not already
  elsewhere” only relocates racers still on space 0.
- **Destroyed racers.** “Destroy” and “lose the race” eliminate the racer for
  the rest of the race. Armadillo ignores destruction, including Blade/Butcher
  and share-space destruction.
- **Male racers.** The Bride card depends on gender, which is not printed as
  structured data. Known female racers are treated as non-male; every other
  racer defaults to male.
- **Leader checks.** Atlas is excluded from leadership checks, as his card
  requires. This applies to the Hare and Copycat interactions.
- **Argus.** His barrier is applied to die-roll main moves. Fixed “instead of
  your turn” abilities set `skipRoll` and may pass him, matching the card's
  “non-die rolling ability” exception.
- **Air/Aura counters.** Air counters stay on the board. Aura counters are
  consumed when they advance a racer, so a single aura cannot chain forever.
- **Blob.** If the space two ahead is already occupied by a Blob counter, the
  next Blob counter is placed two spaces further ahead.
- **Astronaut.** On the first and second turn the Astronaut stops one space
  before the finish instead of placing. From the third turn onward the normal
  finish applies.
- **Battles.** A normal battle is an opposed d6 roll. Chimera attacks with a
  d10. Ties do nothing.
- **Multiple sharers.** Battle cards and Crocodile resolve against the first
  other racer on the space in race order when several racers share it.
- **Racer costs.** The base game has no structured racer-cost data. Where a card
  advances by a destroyed or discarded racer's cost, Cobra and Death Worm use 3
  and Dealer uses a random 1–3 cost for the discarded top card.
- **Passing racer cards.** Chaos passes every racer card to the next player in
  turn order. Clown and Clownfish are modeled by swapping the two racers'
  `ownerId` values; the “player who gave you Clown” restriction is not tracked.
- **Clone tokens.** Clone places two board tokens on the start space. Both roll
  1d6 at the start of Clone's turn. A token that reaches the finish is removed
  and Clone advances 5, standing in for the token's placement.
- **Cthulhu.** The “everyone finishes one extra time” rule is approximated by
  making Cthulhu stop on the space before the finish once. After another racer
  finishes, Cthulhu gains a fixed advance-6 instead-of-turn power.
- **Cultist.** Other racers must land on the finish exactly. An overshoot is
  reflected: they advance to the finish and then move backward for the unused
  movement.
- **Turn skipping.** Cicada and Cockroach use a start-of-turn skip effect
  rather than manipulating the turn order.
- **Chinese Dragon.** Moving another racer to space 12 consumes the Dragon's
  main move, matching the “instead of your turn” timing.
- **Cop.** Speeding tickets subtract from main-move die rolls only. Paying a
  point to clear tickets is not automated.
- **Dancing Hut.** The chosen player's guess is simulated with an independent
  d6 roll rather than persisted as a decision.
- **Chef.** Food counters are stored on the player so leftover counters can
  carry between races, matching “keep all food counters left on this card.”