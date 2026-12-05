import type {
  GameMode,
  GameState,
  PlayerState,
  RaceState,
  RacerState
} from "@magical-athlete/shared";
import { TRACKS } from "@magical-athlete/game-data";
import { transitionPhase } from "../state/transitions";
import {
  resolveBeforeRaceAbilities,
  type BeforeRaceAbilityOptions
} from "./before-race";

export function requiredRacersPerRace(mode: GameMode): number {
  switch (mode) {
    case "STANDARD":
      return 1;
    case "TWO_PLAYER":
    case "THREE_PLAYER_DOUBLE":
      return 2;
  }
}

export function createRace(
  state: GameState,
  raceNumber: number,
  startingPlayerId: string
): GameState {
  if (raceNumber < 1 || raceNumber > state.tournament.totalRaces) {
    throw new RangeError(`Invalid race number: ${raceNumber}`);
  }
  if (!state.players.some((player) => player.id === startingPlayerId)) {
    throw new Error(`Unknown starting player: ${startingPlayerId}`);
  }

  const trackId = state.settings.trackSequence[raceNumber - 1];
  if (!trackId) {
    throw new Error(`No track configured for race ${raceNumber}.`);
  }
  const track = TRACKS[trackId];
  if (!track) {
    throw new Error(`Track not found: ${trackId}`);
  }

  const turnOrder = state.players.map((player) => player.id);
  const currentTurnIndex = turnOrder.indexOf(startingPlayerId);
  // T-10 Time Imp Trample: runners removed from the previous race rejoin this
  // race as extra runners at the saved position.
  const joiners = state.currentRace?.twist?.nextRaceJoiners ?? [];
  const extraRacers: RacerState[] = joiners.map((joiner, index) => ({
    instanceId: `${state.id}:race:${raceNumber}:${joiner.ownerId}:${joiner.racerId}:extra:${index}`,
    racerId: joiner.racerId,
    ownerId: joiner.ownerId,
    position: Math.max(0, Math.min(track.finishPosition, joiner.position)),
    tripped: false,
    eliminated: false,
    finished: false,
    activeAbilities: [],
    temporaryModifiers: [],
    // Extra runners do not count toward the mode's per-race selection quota.
    temporaryData: { timeImpExtra: true }
  }));
  const race: RaceState = {
    raceNumber,
    trackId,
    racers: extraRacers,
    turnOrder,
    currentTurnIndex,
    activeRacerInstanceId: null,
    placements: [],
    abilityQueue: [],
    movementHistory: [],
    startingPlayerId,
    turnStage: "AWAITING_ROLL",
    lastRoll: null,
    rewardsAwarded: false,
    eliminationOrder: [],
    activatedRacerIds: [],
    turnsTakenByPlayerId: Object.fromEntries(
      state.players.map((player) => [player.id, 0])
    )
  };

  const next =
    state.phase === "RACE_PREPARATION"
      ? state
      : transitionPhase(state, "RACE_PREPARATION");
  return {
    ...next,
    currentRace: race,
    currentTurnPlayerId: null,
    tournament: {
      ...next.tournament,
      currentRaceNumber: raceNumber
    }
  };
}

export function selectRacerForRace(
  state: GameState,
  playerId: string,
  racerId: string,
  beforeRace?: BeforeRaceAbilityOptions
): GameState {
  if (state.phase !== "RACE_PREPARATION" || !state.currentRace) {
    throw new Error("Racers can only be selected during race preparation.");
  }

  const player = state.players.find((candidate) => candidate.id === playerId);
  if (!player) {
    throw new Error(`Unknown player: ${playerId}`);
  }
  if (!player.racers.includes(racerId)) {
    throw new Error(`${racerId} is not on ${player.name}'s drafted team.`);
  }
  if (player.usedRacerIds.includes(racerId)) {
    throw new Error(`${racerId} has already been used in this tournament.`);
  }

  const required = requiredRacersPerRace(state.settings.mode);
  const alreadySelected = state.currentRace.racers.filter(
    (racer) =>
      racer.ownerId === playerId && !isExtraRunner(racer)
  );
  if (alreadySelected.length >= required) {
    throw new Error(`${player.name} has already selected ${required} racer(s).`);
  }
  if (alreadySelected.some((racer) => racer.racerId === racerId)) {
    throw new Error(`${racerId} is already selected for this race.`);
  }

  const racer: RacerState = {
    instanceId: `${state.id}:race:${state.currentRace.raceNumber}:${playerId}:${racerId}`,
    racerId,
    ownerId: playerId,
    position: 0,
    tripped: false,
    eliminated: false,
    finished: false,
    activeAbilities: [],
    temporaryModifiers: [],
    temporaryData: {}
  };
  // Burger & Pizza fields a second racer and activates both on its turn.
  const burgerTwin: RacerState | undefined =
    racerId === "burger_and_pizza"
      ? {
          ...racer,
          instanceId: `${racer.instanceId}:twin`,
          temporaryData: { burgerTwin: true, bonusRunner: true }
        }
      : undefined;

  const players = state.players.map((candidate) =>
    candidate.id === playerId
      ? {
          ...candidate,
          usedRacerIds: [...candidate.usedRacerIds, racerId]
        }
      : candidate
  );
  const race: RaceState = {
    ...state.currentRace,
    racers: [
      ...state.currentRace.racers,
      racer,
      ...(burgerTwin === undefined ? [] : [burgerTwin])
    ]
  };

  const allReady = players.every(
    (candidate) =>
      race.racers.filter(
        (racerState) =>
          racerState.ownerId === candidate.id && !isExtraRunner(racerState)
      ).length === required
  );

  if (!allReady) {
    return { ...state, players, currentRace: race };
  }

  const ready = beforeRace
    ? resolveBeforeRaceAbilities(
        { ...state, players, currentRace: race },
        beforeRace
      )
    : { ...state, players, currentRace: race };

  const racing = transitionPhase(ready, "RACING");
  const preparedRace = racing.currentRace ?? race;
  return {
    ...racing,
    currentTurnPlayerId: preparedRace.startingPlayerId,
    currentRace: {
      ...preparedRace,
      currentTurnIndex: preparedRace.turnOrder.indexOf(
        preparedRace.startingPlayerId
      ),
      turnStage: "AWAITING_ROLL",
      lastRoll: null
    }
  };
}

export function selectedRacerCount(player: PlayerState, race: RaceState): number {
  return race.racers.filter(
    (racer) => racer.ownerId === player.id && !isExtraRunner(racer)
  ).length;
}

/** True for bonus runners that do not consume a player's race selection. */
export function isExtraRunner(racer: RacerState): boolean {
  return (
    racer.temporaryData?.timeImpExtra === true ||
    racer.temporaryData?.bonusRunner === true ||
    racer.temporaryData?.burgerTwin === true
  );
}
