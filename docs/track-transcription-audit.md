# Track Transcription Audit

Source image: user-supplied photo containing both sides of the double-sided board, stacked vertically (top: Mild Mile, bottom: Wild Wilds).

Method: local Ollama `gemma4:12b` vision with `think: false`, run over the full image, per-board halves, overlapping tiles, and edge strips, followed by explicit user review of every value the vision pass could not resolve reliably. Lower-level outline/color segmentation was attempted but could not separate the painted spaces.

## Verified data (user ruling 2026-12-03)

Both tracks:

- 30 spaces from START (space 0) to FINISH (space 30).
- Second corner at space 15.

Mild Mile:

- No special spaces.

Wild Wilds:

| Space | Type | Effect |
| --- | --- | --- |
| 1 | Star | Take a bronze 1-point chip |
| 5 | Rock | Trip |
| 7 | Arrow | Move 3 forward |
| 11 | Arrow | Move 1 forward |
| 13 | Star | Take a bronze 1-point chip |
| 16 | Arrow | Move 4 backward |
| 17 | Rock | Trip |
| 23 | Arrow | Move 2 forward |
| 24 | Arrow | Move 2 backward |
| 26 | Rock | Trip |

Board labels seen in the source artwork: `START`, a `1st`/`2nd` gold/silver legend, stars printed with `1`, rocks printed with `TRIP!`, and arrows printed with their distance. Mild Mile prints its space numbers at least at 5, 10, 15, 20, and 25.

## Second Wind tracks (in progress)

Source image: the two board halves embedded in `How_to_play_MASW.pdf` (page 23),
extracted as `whirly-full.png` and `twisty-full.png`.

User ruling 2026-12-04:

- **Twisty Twirl:** the twist effect triggers when a racer passes between
  space 13 and space 14 (i.e. the 13 → 14 boundary).
- The twist mechanic applies to **Twisty Twirl only** (not Whirly World).
- **Whirly World** whirl endpoint pairs:
  `4↔6`, `8↔12`, `11↔15`, `17↔22`, `20↔23`, `24↔28`.
  Twisty Twirl has no whirl spaces.
- The 13 twist cards below are confirmed to be the correct deck.

| # | Name | Effect |
| --- | --- | --- |
| T-01 | Bio-Hazard Containment Breach | The Devourer appears at Start and moves a d6 after every turn. Any runner it passes is ELIMINATED! |
| T-02 | The Fans Demand Chaos | Draw the next 2 twist cards and apply both in order. |
| T-03 | Finish Line Infestation | Any runner that stops on the 2 spaces just before the Finish is pushed back 5. |
| T-04 | Conveyor Belt Reversed | The whole race changes direction: Start becomes Finish and Finish becomes Start! |
| T-05 | Chaos Wand For All | After each turn a die is rolled and that many turns are skipped. |
| T-06 | Mirror World Confirmed | All runners warp to the space after Start. Everyone gets +3 to Main Move for the rest of the race. |
| T-07 | Scrying Pool Hazard | Any runner whose Main Move is 6 or more spaces is ELIMINATED. |
| T-08 | The Leaking Pinata | A point chip lands on every empty space after the first corner. Stop on one to collect it. |
| T-09 | Cease of Randomness | Every player rolls once: that number is the result of all their rolls for the rest of the race. |
| T-10 | Time Imp Trample | The runner that triggered this card is removed from this race but joins the next race as an extra runner! |
| T-11 | Feast on the Ground | The runner in last place immediately moves 7. |
| T-12 | Season Finale Showdown | The 1st and 2nd place runners run a short dice duel from corner 2 to decide the cup! |
| T-13 | The Swap Meet | Every player draws a new runner card and may swap it for their runner on the track. |

Implemented:

- Whirl space type with a paired `warpTo` destination; stopping on either end
  warps to the other end without counting as movement or passing, and does not
  bounce back (single warp, no re-trigger at the destination).
- `TrackDefinition.twistBoundary` records the 13 → 14 crossing on Twisty Twirl.
- `TWIST_CARDS` / `TWIST_DECK` data for all 13 cards.
- The twist draw fires once per race after the triggering move finishes, on
  Twisty Twirl only, and every card resolves in `game-engine/src/twists`.
  Confirmed defaults implemented:
  - T-01 Devourer starts on Start and moves a d6 after every player turn,
    eliminating any unfinished runner it passes.
  - T-04 reverses the race; movement, warps, arrows, the pinata and the
    season finale all follow the current direction, and reaching space 0 wins.
  - T-05 rolls a die after each turn and skips that many upcoming player turns.
  - T-06 warps every unfinished runner to the space after Start and adds +3 to
    all future Main Moves (cumulative).
  - T-07 eliminates a runner whose resolved Main Move is 6+.
  - T-08 places point chips on every empty space after the first corner (12).
  - T-09 fixes each player's Main Move roll for the rest of the race.
  - T-10 removes the triggering runner and re-adds it to the next race at the
    same position (tracked via `TwistState.nextRaceJoiners`).
  - T-11 moves the last-place runner 7; the drawer picks among ties.
  - T-12 settles the race with a duel from corner 2 and awards 1st/2nd.
  - T-13 swaps in a new runner keeping the old runner's position/state, returns
    the old runner to the pool, and updates the player's team roster.
- Twist state is exposed through `RaceState.twist` and rendered in the web
  client (active cards, Devourer, pinata chips, reversed direction).

Still open (needs rule rulings before implementation):

- Second Wind racer names and card text.
- Exact SVG geometry for the Second Wind boards (schematic layout is used for
  now).

## Remaining gaps

- Gold and silver chip point values are still unverified.

Space indices, corner positions, special-space types, and SVG layout coordinates are all user-verified. Both tracks are `VERIFIED` and enabled for play. On 2026-12-03 the user explicitly confirmed that the track geometry as implemented is correct and should be treated as verified; exact pixel-measurement verification is waived by that ruling.

## Implementation status

Track special-space effects are implemented in the movement engine:

- **Star** → awards a bronze 1-point chip to the racer's owner (chip tracked on `PlayerState.bronzeChips`, worth 1 point)
- **Rock** → trips the racer (sets `tripped: true`, skips next main move)
- **Arrow** → chains a separate `TRACK_MOVE` by the arrow's signed delta; arrow moves can themselves trigger further space effects
- **Whirl** → warps the racer to its paired space without counting as movement or passing, and without re-triggering the destination whirl

All effects are covered by automated unit tests in `packages/game-engine/src/movement/central-movement-engine.test.ts`.

## Verification status

- Space data: **2 / 2** tracks verified.
- SVG layout coordinates: **2 / 2** tracks verified by explicit user ruling (2026-12-03).
- Special-space effects: **implemented and tested**.
- Tracks enabled for play: **2 / 2**.
