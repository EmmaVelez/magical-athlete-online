# Racer Transcription Audit

## Purpose

Release gate for all 36 original racer cards. No ability may be implemented or enabled until its card source, applicable edition, timing, interactions, and automated tests have been verified.

## Source and method

- Source: user-supplied `magical-athlete.pdf`, card pages 22–25.
- PDF page 27 confirms 36 racers and 36 racer cards.
- Local vision model: Ollama `gemma4:12b` (vision capable), temperature 0.
- Completed pass: all 36 cards rendered at 8× resolution, cropped, and transcribed locally on 2026-12-03.
- Cross-check: PDF text-layer coordinates, the development specification, and normalized card text in `packages/game-data/src/racers/card-text.ts`.
- The PDF text layer contains duplicated/alternate ability blocks. Raw extraction is not sufficient to select an edition.
- Vision output is an aid, not permission to guess. Unreadable, conflicting, or layout-ambiguous records remain unverified or blocked.

## Status definitions

- **VERIFIED:** card association and transcription are verified for the selected original-game rules. This does **not** mean the ability is implemented or tested.
- **UNVERIFIED:** an edition choice or card/ability association still requires manual review.
- **BLOCKED:** a direct source conflict or missing modifier prevents implementation.

Ability implementation and automated tests are tracked separately. Every verified card now has an implemented handler and tests; racer records stay disabled until scoring-chip values are verified and persistence is ready.

## Audit register

| # | Stable ID | Racer | PDF page | Ability / transcription finding | Card status | Automated ability tests |
|---:|---|---|---:|---|---|---|
| 1 | `alchemist` | Alchemist | 22 | Transmute 'n' Scoot; roll 1–2 may become 4 | VERIFIED | Not started |
| 2 | `baba_yaga` | Baba Yaga | 22 | Leg It; Duelist/Hypnotist trip interactions retained | VERIFIED | Not started |
| 3 | `banana` | Banana | 22 | The Slip | VERIFIED | Not started |
| 4 | `blimp` | Blimp | 22 | Blow It; user selected visible +3 over duplicate +2 text | VERIFIED | Not started |
| 5 | `centaur` | Centaur | 22 | Hoofwhack | VERIFIED | Not started |
| 6 | `cheerleader` | Cheerleader | 22 | Rah Rah; user selected start-of-turn timing | VERIFIED | Not started |
| 7 | `coach` | Coach | 22 | Good Hustle | VERIFIED | Not started |
| 8 | `copycat` | Copycat | 22 | Copy That | VERIFIED | Not started |
| 9 | `dicemonger` | Dicemonger | 22 | Dicey Deals | VERIFIED | Not started |
| 10 | `duelist` | Duelist | 23 | Duel! | VERIFIED | Not started |
| 11 | `egg` | Egg | 23 | Scramble; retain Egg token and before-race powers | VERIFIED | Not started |
| 12 | `flip_flop` | Flip Flop | 23 | Flop Flip; simultaneous warp/swap | VERIFIED | Not started |
| 13 | `genius` | Genius | 23 | Think Good | VERIFIED | Not started |
| 14 | `gunk` | Gunk | 23 | Goop 'Em; movement amount, not die result | VERIFIED | Not started |
| 15 | `hare` | Hare | 23 | Hubris; original no-bronze text selected, alternate recorded | VERIFIED | Not started |
| 16 | `heckler` | Heckler | 23 | Schadenfreude | VERIFIED | Not started |
| 17 | `huge_baby` | Huge Baby | 23 | Really Huge; displacement is not movement | VERIFIED | Not started |
| 18 | `hypnotist` | Hypnotist | 23 | Hssssst; user selected start-of-turn timing | VERIFIED | Not started |
| 19 | `inchworm` | Inchworm | 24 | Wriggle | VERIFIED | Not started |
| 20 | `lackey` | Lackey | 24 | User selected PDF-layout association: Very Good Sire | VERIFIED | Not started |
| 21 | `leaptoad` | Leaptoad | 24 | Jumpfrog | VERIFIED | Not started |
| 22 | `legs` | Legs | 24 | Jog | VERIFIED | Not started |
| 23 | `lovable_loser` | Lovable Loser | 24 | D'Aww; user selected start-of-turn bronze 1-point chip | VERIFIED | Not started |
| 24 | `magician` | Magician | 24 | User selected PDF-layout association: Flop Flip Poof | VERIFIED | Not started |
| 25 | `mastermind` | Mastermind | 24 | Know-It-All | VERIFIED | Not started |
| 26 | `mouth` | M.O.U.T.H. | 24 | Chomp | VERIFIED | Not started |
| 27 | `party_animal` | Party Animal | 24 | Animal Magnetism; user selected start-of-turn timing | VERIFIED | Not started |
| 28 | `romantic` | Romantic | 25 | Ah, Love! | VERIFIED | Not started |
| 29 | `rocket_scientist` | Rocket Scientist | 25 | Kablooey | VERIFIED | Not started |
| 30 | `scoocher` | Scoocher | 25 | Scooch Scooch | VERIFIED | Not started |
| 31 | `sisyphus` | Sisyphus | 25 | Keep Rollin' | VERIFIED | Not started |
| 32 | `skipper` | Skipper | 25 | Salty Dog | VERIFIED | Not started |
| 33 | `stickler` | Stickler | 25 | Actually... | VERIFIED | Not started |
| 34 | `suckerfish` | Suckerfish | 25 | Sucker!; optional wording differs slightly in duplicate text | VERIFIED | Not started |
| 35 | `third_wheel` | Third Wheel | 25 | Roll Through | VERIFIED | Not started |
| 36 | `twin` | Twin | 25 | User selected visible Double Dip over specification's draw-three description | VERIFIED | Not started |

## User-resolved source rulings (2026-12-03)

1. **Blimp:** use the visible **+3** modifier before the second corner; retain the duplicate +2 text only as source history.
2. **Cheerleader, Hypnotist, Party Animal:** use **start-of-turn** timing from the original specification.
3. **Lovable Loser:** use **start-of-turn** timing and a **bronze 1-point chip**.
4. **Lackey / Magician:** follow the PDF layout association. Lackey uses **Very Good Sire**; Magician uses **Flop Flip Poof**. This intentionally overrides the supplied specification's associations.
5. **Twin:** use the visible **Double Dip** card, not the specification's draw-three description.
6. **Hare:** use the original **no-bronze-point** version.
7. **Trigger priority:** racetrack spaces, current player, then other players clockwise.

These are explicit user rulings. No further source research is required before implementing the corresponding handlers.

## Required interaction audit

All requested interaction tests now pass: Banana + Duelist, Banana + Hypnotist, Gunk + Lackey, Coach + Legs, Copycat + Huge Baby, Scoocher + Dicemonger, Scoocher + Leaptoad, Scoocher + Suckerfish, Huge Baby displacement, Duelist near finish, Stickler overshoot, and Sisyphus repeated sixes.

## Completion rule

All card transcriptions are verified and all 36 handlers are implemented and tested. Player-facing ability prompts and server-authoritative action execution are implemented; the roster remains disabled for release until scoring-chip values are verified and persistence is ready.

- Card transcriptions verified: **36 / 36**
- Unverified: **0 / 36**
- Blocked: **0 / 36**
- Abilities implemented: **36 / 36**
- Abilities enabled for play: **0 / 36**
