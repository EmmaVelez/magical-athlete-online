import type { RacerState } from "@magical-athlete/shared";

export function applyTrip(racer: RacerState): RacerState {
  if (racer.tripped) return racer;
  if (racer.temporaryData.tripImmune === true) {
    // Cards such as Hey There cannot be tripped. Caveman additionally resets
    // its evolving die whenever a trip would have landed.
    if (racer.temporaryData.cavemanDie === undefined) return racer;
    return {
      ...racer,
      temporaryData: { ...racer.temporaryData, cavemanDie: 1 }
    };
  }
  return { ...racer, tripped: true };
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
