import type { RacerState } from "@magical-athlete/shared";

export function applyTrip(racer: RacerState): RacerState {
  return racer.tripped ? racer : { ...racer, tripped: true };
}

export interface TripTurnResolution {
  racer: RacerState;
  skipMainMove: boolean;
}

/**
 * A tripped racer skips its next main move without rolling, then recovers.
 * Trip status is independent of any turn counter.
 */
export function resolveTripAtTurnStart(racer: RacerState): TripTurnResolution {
  if (!racer.tripped) {
    return { racer, skipMainMove: false };
  }
  return {
    racer: { ...racer, tripped: false },
    skipMainMove: true
  };
}
