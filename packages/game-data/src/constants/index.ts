import type { GameMode, TrackId } from "@magical-athlete/shared";

export const STANDARD_TRACK_SEQUENCE: TrackId[] = [
  "mild_mile",
  "wild_wilds",
  "mild_mile",
  "wild_wilds"
];

export const SECOND_WIND_TRACK_SEQUENCE: TrackId[] = [
  "whirly_world",
  "twisty_twirl",
  "whirly_world",
  "twisty_twirl"
];

export const COMBINED_TRACK_SEQUENCE: TrackId[] = [
  "mild_mile",
  "wild_wilds",
  "whirly_world",
  "twisty_twirl"
];

export const DEFAULT_MAIN_MOVE_DIE = {
  sides: 6,
  minimum: 1,
  maximum: 6
} as const;

export const PLAYER_COUNT_BY_MODE: Record<GameMode, { min: number; max: number }> = {
  STANDARD: { min: 3, max: 6 },
  TWO_PLAYER: { min: 2, max: 2 },
  THREE_PLAYER_DOUBLE: { min: 3, max: 3 }
};

/**
 * Placeholder only. Release scoring must be checked against the physical
 * point-chip inventory and race-reward components before being enabled.
 */
export const SCORING_TABLE_STATUS = "UNVERIFIED" as const;

/**
 * Returns the track sequence for a given expansion set and number of races.
 * - original: Mild Mile, Wild Wilds, Mild Mile, Wild Wilds
 * - second_wind: Whirly World, Twisty Twirl, Whirly World, Twisty Twirl
 * - combined: Mild Mile, Wild Wilds, Whirly World, Twisty Twirl
 */
export function trackSequenceForExpansion(
  expansionSet: "original" | "second_wind" | "combined",
  totalRaces: number = 4
): TrackId[] {
  const base =
    expansionSet === "original"
      ? STANDARD_TRACK_SEQUENCE
      : expansionSet === "second_wind"
        ? SECOND_WIND_TRACK_SEQUENCE
        : COMBINED_TRACK_SEQUENCE;

  // Repeat the base sequence to fill totalRaces
  const result: TrackId[] = [];
  for (let i = 0; i < totalRaces; i++) {
    const track = base[i % base.length];
    if (!track) throw new Error(`No track at index ${i % base.length}`);
    result.push(track);
  }
  return result;
}
