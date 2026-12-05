# Custom Fan Racers

Sources: `magicalAthleteRacers.pdf` (pages 1–10),
`magicalAthleteRacers11-20.pdf` (pages 11–20),
`magicalAthleteRacers21-30.pdf` (pages 21–30), and
`magicalAthleteRacers31-42.pdf` (pages 31–42).

The four page batches contain 375 cards. **367 are included and implemented**.
Eight would duplicate a racer that is already in the pool and are omitted:

- Baba Yaga (pages 1–5) duplicates the official Baba Yaga;
- Centaur, Cheerleader, and Coach (pages 6–10) repeat official racers;
- Cheetah (pages 6–10) repeats the official Second Wind racer;
- Genius (page 16) repeats the official Genius;
- Icarus (page 19) repeats the Second Wind Icarus;
- Inch Worm (page 20) repeats the official Inchworm.

## Current status

- Card names, categories, summaries, and full card text are recorded in
  `packages/game-data/src/racers/custom.ts`.
- All 367 custom racers on pages 1–42 are implemented through 518 ability
  definitions in `packages/game-data/src/abilities/custom-definitions.ts` and
  the handlers in
  `packages/game-engine/src/abilities/handlers/custom.ts`.
- The 90 cards on pages 21–30 use `implementationStatus: "IMPLEMENTED"`,
  `abilityId: customAbilityId(id)`, and full card text.
- The 105 cards on pages 31–42 use `implementationStatus: "IMPLEMENTED"`,
  `abilityId: customAbilityId(id)`, and full card text. Their handlers are
  registered through the `CUSTOM_NEXT_HANDLERS` group.
- Custom racers join the draft only when the game is created with
  `customRacersEnabled: true` (the “Include custom fan cards” checkbox on the
  game-creation screen). With all 367 implemented base fan cards plus the 24
  draftable cards from the third supplied batch, the draft pool contains 427
  racers; otherwise it remains the 36 official racers.
- Racer records remain `enabled: false`, matching the official racer rollout
  policy until scoring-chip values and persistence are verified.

## Third supplied batch (27 cards)

A third fan batch was supplied as three card sheets (`custom-racer-sheets.pdf`,
sheets 1–3). It is stored separately in
`packages/game-data/src/racers/alt-custom.ts` so reprinted names can coexist
with the earlier fan versions. Cupid, Bride, and Caterpillar use the `_alt`
suffix; Groom and Princess collide with pages 21–30 fan cards and are stored as
`groom_alt` and `princess_alt`.

- **24 cards are implemented** through
  `packages/game-data/src/abilities/alt-custom-definitions.ts` and
  `packages/game-engine/src/abilities/handlers/alt-custom.ts`.
- **3 cards are catalogued but blocked from the draft** because they need data
  the engine does not have yet:
  - **Agent F** — hidden roll plus another player calling out a lie.
  - **Dust Bunnies** — track-space colours are not transcribed.
  - **Princess** (third-batch `princess_alt`) — carrying, point-chip
    payment/refund, and the carried second-place finish need a multi-player
    interaction model.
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

For the current tracks, a marked space is any space index that is a multiple of 5. A marked-space ability triggers when a racer ends its move on that space.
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
  requires. This applies to the Hare and Copycat interactions. Gargoyle is not
  treated as the leader once any racer has finished, so a lone remaining
  Gargoyle cannot stall the race by repeatedly losing its turn.
- **Turn-scoped roll modifiers.** A modifier with
  `expiresAt: "END_OF_TURN"` is consumed by the modified racer's next main move
  instead of accumulating across turns. Permanent and end-of-race modifiers
  remain in place.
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

## Pages 11–20 interpretations

- **End-of-race scoring.** The engine has no separate end-of-race step.
  Delivery Woman scores when her last package counter is removed; Duchess
  scores her remaining pool when she finishes; the wish racers score unspent
  wish counters when they finish; IT Guy checks the counter when he finishes.
- **Packages, wishes, cookies, and time tokens.** These are stored as temporary
  racer data or player counters. Wishes and cookies are spent automatically at
  the start of a holder's turn (the wish racer also advances). This stands in
  for a player choice, because the engine has no free-standing “spend a token”
  action.
- **Choose a racer and a number.** Doomsayer and Haetae present one combined
  choice (`racerId|number` or `playerId|number`) so both values survive the
  decision replay.
- **Doctor and Honey Badger.** Doctor prevents every destruction while in the
  race, advancing 7 each time. Honey Badger cannot be destroyed, is ignored by
  movement modifiers, and is never considered to share a space.
- **Executioner.** Affected racers have all abilities disabled until
  Executioner's next turn; the flag is cleared at that turn start.
- **Frankenstein.** Starts one space before the finish, moves backwards until it
  passes or is passed, then rolls forward once and moves normally. If it is the
  last active racer, the power is retired immediately so the race can finish.
- **Invisible Man.** Tracks a running d6 total and warps to that total each
  turn; reaching four spaces before the finish places him.
- **Jester and Joker.** Rolls 3d6; without trips they move the jester, the
  nearest racer ahead, and the nearest racer behind. Trips use the simplified
  total-movement clause.
- **Golem and Hydra.** Golem resolves all other racers' rolls in one effect.
  Hydra places up to four markers and does not move the existing markers.
- **Familiar and Historian.** These depend on roster and discard-pile state the
  base game does not model, so they are registered as no-op passive abilities.
- **Geisha.** Blocks a male passer whose main-move roll was not 5 or 6 by moving
  them directly behind her. Non-die abilities are not distinguished.
- **Griffin and Groom.** Use the known-female list from the Bride card. The
  pages 11–20 female racers used by those checks are included in that list.
- **Doppleganger and Imp.** Copying replaces the racer's active ability list
  until the start of its next turn, when the printed ability is restored.
  Doppleganger copies one racer's ability and sex text, but the sex change
  itself is not modelled; Imp chooses a racer instead of drawing the top card.
- **Die-roll penalties.** Demon, Devil, Frost Giant, Jack Frost, and Grandpa
  modify main-move rolls. The base game's modifier hook does not cover battle
  rolls or ability rolls, so those rolls are unchanged.
- **Geek.** A natural 20 places Geek immediately and awards one extra copy of
  the placement points.
- **General.** The start-on-space-3 bonus also applies to General itself when it
  is the racer taking part in the race.
- **Gaia and Franklin.** Gaia measures “directly in front of the leader” from
  the highest position on the board, including her own. Franklin advances the
  kite first and then pulls it back four spaces only if he is standing on the
  space it just reached.

## Pages 21–30 implementation notes

- The 90 cards on pages 21–30 (Kappa through Pteranodon) use source document
  `magicalAthleteRacers21-30.pdf` and the same handler/definition pipeline as
  the earlier batches.
- `Necromancer` and `Ninja` each appear twice as different cards. They are
  stored as `necromancer` / `necromancer_2` and `ninja` / `ninja_2` so both
  printed racers keep distinct abilities.
- Several printed rules need concepts the engine does not model. They use these
  conservative approximations:
  - **Lamia.** Steals 1 point from every opponent that has a point at race
    start, then returns one stolen point whenever she shares a space with that
    player. Once all stolen points are returned, sharing advances her 3.
  - **Leprechaun.** The pot starts on Leprechaun and moves when it shares a
    space. The first finish event automatically trades the pot for 3 points to
    its holder, since there is no end-of-race trade prompt.
  - **Mummy.** Sharing a space removes one curse from the other player
    automatically. The end-of-race curse penalty is resolved at the first
    finish event.
  - **Noble.** Starts each race with 3 Noble points. Spending a point advances
    6 instead of rolling; points left at the first finish event are added to
    the score rather than carried between races.
  - **Oracle.** Guesses once at the start of each racer's turn and checks the
    guess against that turn's main roll. Battle and ability rolls are not
    guessed.
  - **Pilot.** The airplane counter advances 3 at the start of Pilot's turn.
    Sharing its space at any point warps Pilot to the finish.
  - **Midas.** Gold counters are tracked per player. The bonus applies to
    main-move rolls only; battle and ability rolls are unchanged.
  - **Pandora.** The box is placed on a random empty space rather than chosen
    by the player.
  - **Pteranodon.** Follows another racer's ±6 movement in the same direction,
    matching Allosaurus and Beipiaosaurus.
  - **Kappa / Maggot / Necromancer / Ninja.** The discard-return, extra-racer,
    and token/counter-skipping parts are no-ops where the engine has no matching
    state; the racer still races normally.
  - **Lich.** A racer that starts its turn on the Lich's space has its main
    move halved (rounded up), including fixed “instead of your turn” movement,
    implemented through the existing modifier pipeline.
  - **Mammoth.** The “two finishes” clause requires stopping one space before
    the finish twice; the flag is tracked but the second finish is left to the
    normal finish flow.
  - **Medic.** Protection is automatic inside the elimination path: a Medic
    saves the first racer that would be eliminated and advances 5 instead.
    There is no per-race use limit because the engine has no optional
    destruction prompt.
  - **Monk.** The no-target/no-share rules are enforced for elimination,
    tripping, movement modifiers, and share-space checks. A small number of
    direct warp/push effects can still move Monk because the engine applies
    those centrally.
  - **Mania.** The reversed start/finish direction is approximated by the
    pass-space interaction rather than mirrored board geometry.
  - **Odysseus.** The Trojan Horse is a board counter that advances 5 each
    turn; its finish still resolves through normal racer finishing, and the
    “next player skips placing” clause is not modelled.
  - **Poseidon / Miner / Plumber / Pollution.** Placed counters are
    consumed on the first matching stop, with effects mapped onto movement,
    points, or elimination. Poseidon's “counts as two spaces” rule is
    approximated by moving an opponent back 1 after it lands on water.
  - **Pestilence.** Opposing racers are destroyed at race start; the optional
    1-point prevention payment is not offered.
  - **Philosopher.** The engine emits activation events after effects resolve,
    so Philosopher gains 1 when a non-mandatory ability activates but cannot
    retroactively cancel it.
  - **Piranha.** The destroyed racer is eliminated; the printed replacement
    racer from the deck is not created.
  - **End-of-race trades and scoring.** Postman, Noble, Leprechaun, Orcus,
    Nostradamus, and Prophet award or adjust points at the first finish event
    because the engine has no separate end-of-race scoring phase.
- `Ninja` and `Martial Artist` both use the `skip_occupied_spaces` movement
  flag, which lets the racer pass occupied spaces without stopping.

## Pages 31–42 implementation notes

- The 105 cards on pages 31–42 (Puppeteer through Zeus) use source document
  `magicalAthleteRacers31-42.pdf` and the same handler/definition pipeline as
  the earlier batches.
- Full printed card text is recorded in `CUSTOM_RACER_CARD_TEXT`.
- Sphinx and Yama are cut off at the bottom of the source scan. Their available
  text is preserved and the truncation is noted on the card record.
- Werewolf is stored as `werewolf_2` because the third supplied batch already
  uses the `werewolf` id.
- Several printed rules need concepts the engine does not model. They use these
  conservative approximations:
  - **Racer deck.** Ra, Scout, Summoner, Vulture, Shapeshifter, and Twinsies
    draw or copy from a racer deck that is not modelled. Ra and Twinsies copy
    the abilities of existing racers; Shapeshifter stores five random racers and
    copies one per turn; Scout and Summoner are no-ops outside the race;
    Vulture uses a random 1–3 cost for the missing discard pile.
  - **Draft-time and roster powers.** Scout, Spy, and Sergeant act before or
    between races, so their race-time handlers are no-ops.
  - **Automatic choices.** Where a card lets a player pick a target or number,
    the handler uses a deterministic or random stand-in: Robber, Robinhood, and
    Thief take from the highest-scoring opponent; Valkyrie picks a random
    sharer, Twinsies copies a random racer, and Viceroy picks a random number.
    Robot keeps its rolled dice in the rolled order, and Ra draws random
    optional abilities.
  - **Multiple tracks.** Snake Charmer and Snek refer to a second, inner track.
    Snake Charmer is a no-op; Snek halves main-move rolls but does not change
    tracks or leadership checks.
  - **Finish manipulation.** Puppeteer and Rebel use `VOID_FINISH` to cancel a
    recorded finish. Puppeteer removes the first non-Puppeteer finisher; Rebel
    spends a cause counter and moves the finisher back one space.
  - **Scarecrow.** The −1 main-move modifier is implemented. The printed
    last-place-to-first-place reordering is not modelled.
  - **Roc.** The untouchable checks suppress marked-space and share-space
    events for Roc, but trap-style counters that look only at positions can
    still affect it.
  - **Robot and Robot Zombie.** The rolled dice are stored in temporary data and
    consumed in order each turn.
  - **Shapeshifter, Twinsies, Unicorn, and Vampire/Vampiress sharing.** Copying
    replaces the racer's active ability list; sex changes are not modelled.
  - **Santa, Sultan, Sultana, Snowman, Viceroy, and Wolf.** Card points and
    tokens are player or racer counters. End-of-race leftovers are awarded at
    the first finish event because there is no separate scoring phase.
  - **Board counters.** Rogue, Sniper, Spectre, Squirrel, Sultan, Surfer, Tiger,
    Water Elemental, and Zeus place counters and resolve them on a matching
    stop or share. Counters that would chain repeatedly are resolved with a
    single warp or movement.
  - **Roll replacement.** Ranger, Rhinoceros, Snek, Water Elemental, and the
    reroll half of Vampire replace the main-move amount. Battle and ability
    rolls are not modified.
  - **Battles.** Samurai, Sand Worm, Sumo, Viking, Warrior, Wendigo, War, and
    Wrestler use an opposed d6. Wrestler spends a chair automatically for +1
    while chairs remain. Sand Worm treats the missing racer cost as 3.
  - **Copying and global disabling.** Will-o'-the-Wisp disables other racers'
    abilities during its turn and permanently after it finishes. Superhero,
    Scholar, Student, Sorcerer, Sorceress, Zephyrus, Yeti, and the other
    “instead of your turn” cards set a fixed main-move amount and skip the roll.
  - **Truncated cards.** Sphinx simulates the opponent's high/low guess and
    uses 3 spaces for the cut-off advance; Yama destroys the sharers and
    advances Yama 1.
