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

## Remaining gaps

- SVG layout coordinates exist but are **approximate** — they match the visible grid structure but need exact pixel measurements from higher-resolution board artwork before tracks can be enabled.
- Gold and silver chip point values are still unverified.

No approximate gameplay geometry affects rules — space indices, corner positions, and special-space types are all user-verified. Both tracks are `VERIFIED` and enabled for play; SVG coordinates are approximate and may be refined later.

## Implementation status

Track special-space effects are implemented in the movement engine:

- **Star** → awards a bronze 1-point chip to the racer's owner (chip tracked on `PlayerState.bronzeChips`, worth 1 point)
- **Rock** → trips the racer (sets `tripped: true`, skips next main move)
- **Arrow** → chains a separate `TRACK_MOVE` by the arrow's signed delta; arrow moves can themselves trigger further space effects

All effects are covered by automated unit tests in `packages/game-engine/src/movement/central-movement-engine.test.ts`.

## Verification status

- Space data: **2 / 2** tracks verified.
- SVG layout coordinates: **2 / 2** tracks have approximate coordinates; exact pixel verification pending.
- Special-space effects: **implemented and tested**.
- Tracks enabled for play: **2 / 2**.
