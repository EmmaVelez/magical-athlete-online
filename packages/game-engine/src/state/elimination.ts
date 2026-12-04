import type { GameState, RacerState } from "@magical-athlete/shared";

export function eliminateRacer(racer: RacerState): RacerState {
  if (racer.eliminated) return racer;
  return {
    ...racer,
    eliminated: true,
    activeAbilities: []
  };
}

export function eliminateRacerInGame(
  state: GameState,
  racerInstanceId: string
): GameState {
  if (!state.currentRace) {
    throw new Error("No active race.");
  }

  let found = false;
  const racers = state.currentRace.racers.map((racer) => {
    if (racer.instanceId !== racerInstanceId) return racer;
    found = true;
    return eliminateRacer(racer);
  });

  if (!found) {
    throw new Error(`Racer instance not found: ${racerInstanceId}`);
  }

  return {
    ...state,
    currentRace: {
      ...state.currentRace,
      racers
    }
  };
}
