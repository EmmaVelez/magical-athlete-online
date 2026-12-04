import type { GameMode, TrackId } from "@magical-athlete/shared";

export const STANDARD_TRACK_SEQUENCE: TrackId[] = [
  "mild_mile",
  "wild_wilds",
  "mild_mile",
  "wild_wilds"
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
