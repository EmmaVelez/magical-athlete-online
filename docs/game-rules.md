# Game Rules Specification

## Source and status

Primary source: user-supplied `magical-athlete.pdf` (28 pages), especially setup/rules pages 11–21 and variants on page 26. This document records implementation requirements; it is not a claim that every rule is implemented.

**Unverified for release:** gold/silver point values and exact track geometry.

**Implemented in the headless rules engine:** standard, two-player, and three-player double-racer drafts; racer selection; standard and double-racer turns; movement, passing, sharing, warping, swapping, tripping, elimination, finish placement, race scoring, four-race tournament progression, and all 36 racer ability handlers. Track special spaces and original track geometry are not implemented yet.

**User-resolved variant rulings:** the two-player second draft swaps the A/B pattern to BAABBAAB. In two-player races, each player activates one racer on their first turn and both racers on subsequent turns.

## Components (PDF page 27)

- 1 double-sided racetrack
- 36 racer tokens and 36 racer cards
- 6 dice
- 4 gold first-place chips and 4 silver second-place chips
- 9 bronze 3-point chips and 16 bronze 1-point chips
- 1 rulebook

The chip inventory is verified from the PDF text. Numeric values printed on the gold and silver chips still require image transcription before the scoring table is enabled.

## Standard setup and recruitment

Standard game: 3–6 players, four drafted racers per player, four races.

1. Reveal twice as many racers as players.
2. Roll off for draft order. Highest roll drafts first; ties are resolved by the next-highest roll, with a full reroll if everyone ties.
3. Draft clockwise; the last player picks again and the direction reverses.
4. Complete the snake draft so each player has two racers.
5. Repeat with a second revealed row, starting with the player to the left of the original starting player.
6. Each player finishes with four racers.

Each racer may be used only once per tournament. Before each race, all players simultaneously select and reveal one unused racer. Tokens begin on Start.

## Race sequence and turn structure

Default schedule: Mild Mile, Wild Wilds, Mild Mile, Wild Wilds. A group may agree to another schedule before the game.

Before race 1, roll off to determine the starting player. On a turn, the active player rolls a six-sided die and moves that many spaces: the **main move**. Turns proceed clockwise. Powers may create additional movement that is not a main move.

The race ends immediately when the second racer crosses the finish line. First and second take the top gold and silver chips respectively. Used racers/tokens leave play. The next race uses new racers. The player with the farthest-behind racer in the previous race starts; the first eliminated racer counts as farthest behind. Flip the track.

After race 4, highest score wins. Ties remain ties.

## Core definitions

- **Ahead/behind:** based on stopped position relative to finish/Start. Racers sharing a space are neither ahead nor behind each other.
- **Alone:** not sharing a space.
- **Last place:** closest to Start. **Lead:** closest to finish, excluding racers that already finished.
- **Move:** changing spaces because of a main move, power, or another effect that specifically says “move.” Moving 0 does not trigger movement powers.
- **Passing:** start a move behind a racer and end that same move ahead of them.
- **Sharing:** both racers must be stopped on the space. Temporary overlap during movement or warping does not count.
- **Space:** Start through finish inclusive. Start is a space; anything beyond finish is not.
- **Stopping:** finishing movement onto a space or otherwise arriving there, including by warp.
- **Warp:** place the token on the new space without counting as movement or passing.
- **Trip:** finish the current move, turn the token face down, skip the next main move without rolling, then recover. Other powers and non-main-move movement still work.

Additional rules:

1. A reroll makes the previous roll cease to have happened, including its triggers.
2. Powers that trigger from racers stopping together still trigger on simultaneous arrival.
3. “Before my main move” and similar once-per-timing powers happen only once per turn.
4. Powers deactivate after their racer wins or leaves the race unless stated otherwise.
5. A reroll applies only to the most recently rolled die.
6. For a true infinite loop, complete the loop once in its established order, then end it. Repeated non-loop interactions such as Scoocher/Suckerfish may continue.

## Track space data

Both original tracks run **30 spaces from START to FINISH**, with the second corner at space 15. Space data was transcribed from the board artwork and confirmed by explicit user ruling on 2026-12-03.

**Mild Mile:** no special spaces.

**Wild Wilds:**

- **Stars (bronze 1-point chip):** spaces 1 and 13.
- **Rocks (trip):** spaces 5, 17, and 26.
- **Arrows:** space 7 moves 3 forward, 11 moves 1 forward, 16 moves 4 backward, 23 moves 2 forward, and 24 moves 2 backward.

- **Rock:** when you stop there, trip.
- **Star:** when you stop there, take a bronze 1-point chip.
- **Arrow:** when you stop there, move the displayed number in the indicated direction. This is a separate move and is never part of the main move.

SVG layout coordinates are still pending, so both tracks remain disabled for player-facing play. Track special-space effects (star, rock, arrow) are implemented in the movement engine and covered by automated tests.

## Ability timing and priority

“Can” means optional; other powers are mandatory. The implementation specification requires simultaneous resolution in this order:

1. Racetrack spaces.
2. Current player.
3. Other players clockwise.

The visual ordering on PDF page 15 must be checked before coding this priority. Multiple abilities controlled by one player retain a documented rules-engine order.

## Two-player variant (PDF page 26)

- Reveal 8 racers and draft ABBAABBA. Repeat with 8 more in reverse order. Each player has 8 racers.
- Each player selects two different racers per race; four racers participate. Each player has two dice.
- On a player's first turn, choose one racer. Later turns may activate either racer, fully resolving one before the other.
- After race 1, the player who received fewer points in the previous race starts; tied players roll off.
- “Other racer” triggers include the player's second racer.

## Three-player double-racer variant (PDF page 26)

- Reveal 6 racers and snake draft. Repeat four drafts, rotating the starting player. Each player has 8 racers.
- Each player selects two racers per race; six racers participate. Each racer has its own die.
- During a turn, move both racers in the chosen order, fully resolving one before the other.
- “Other racer” triggers include the player's second racer.

## Rules still requiring source transcription

- Gold/silver chip values and complete configurable scoring table.
- Mild Mile and Wild Wilds geometry, corners, special spaces, and arrow values.
- Exact visible card text/edition where duplicate PDF text differs.
- Visual trigger-priority diagram on page 15.
