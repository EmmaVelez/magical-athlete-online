import type {
  GameState,
  RaceResult,
  RaceState
} from "@magical-athlete/shared";
import { rollDieForGame } from "../dice/game-random";
import type { RandomSource } from "../rng/random";
import { transitionPhase } from "../state/transitions";
import { createRace } from "./setup";

export function completeRace(state: GameState): GameState {
  const race = requireRace(state);
  if (race.rewardsAwarded) {
    return state;
  }
  if (state.phase !== "RACE_COMPLETE") {
    throw new Error("A race can only be scored after it is complete.");
  }

  const pointsByPlayerId: Record<string, number> = Object.fromEntries(
    state.players.map((player) => [player.id, 0])
  );
  for (const placement of race.placements) {
    pointsByPlayerId[placement.playerId] =
      (pointsByPlayerId[placement.playerId] ?? 0) + placement.pointsAwarded;
  }

  const players = state.players.map((player) => ({
    ...player,
    score: player.score + (pointsByPlayerId[player.id] ?? 0)
  }));
  const result: RaceResult = {
    raceNumber: race.raceNumber,
    trackId: race.trackId,
    placements: race.placements,
    pointsByPlayerId
  };
  const nextPhase =
    race.raceNumber >= state.tournament.totalRaces
      ? "FINAL_SCORING"
      : "NEXT_RACE";

  const next = transitionPhase(
    {
      ...state,
      players,
      tournament: {
        ...state.tournament,
        raceResults: [...state.tournament.raceResults, result]
      }
    },
    nextPhase
  );

  return {
    ...next,
    currentRace: { ...race, rewardsAwarded: true }
  };
}

export function advanceToNextRace(
  state: GameState,
  random: RandomSource
): GameState {
  if (state.phase !== "NEXT_RACE") {
    throw new Error("The next race can only be prepared after race scoring.");
  }
  const race = requireRace(state);
  const tied = getFarthestBehindPlayers(race);
  if (tied.length === 0) {
    throw new Error("No eligible player can start the next race.");
  }

  let nextState = state;
  let startingPlayerId = tied[0]!;
  if (tied.length > 1) {
    const rolled = rollDieForGame(state, random, tied.length);
    startingPlayerId = tied[rolled.roll.result - 1]!;
    nextState = rolled.state;
  }

  return createRace(nextState, race.raceNumber + 1, startingPlayerId);
}

export function finalizeTournament(state: GameState): {
  state: GameState;
  winnerIds: string[];
} {
  if (state.phase !== "FINAL_SCORING") {
    throw new Error("The tournament can only be finalized after final scoring.");
  }

  const highScore = Math.max(...state.players.map((player) => player.score));
  const winnerIds = state.players
    .filter((player) => player.score === highScore)
    .map((player) => player.id);
  const completed = transitionPhase(state, "GAME_COMPLETE");

  return {
    state: {
      ...completed,
      tournament: {
        ...completed.tournament,
        winnerIds
      }
    },
    winnerIds
  };
}

export function getFarthestBehindPlayers(race: RaceState): string[] {
  const firstEliminatedId = race.eliminationOrder?.[0];
  if (firstEliminatedId) {
    const eliminated = race.racers.find(
      (racer) => racer.instanceId === firstEliminatedId
    );
    if (eliminated) {
      return [eliminated.ownerId];
    }
  }

  const lowestByPlayer = new Map<string, number>();
  for (const racer of race.racers) {
    const effectivePosition = racer.eliminated ? -1 : racer.position;
    const current = lowestByPlayer.get(racer.ownerId);
    if (current === undefined || effectivePosition < current) {
      lowestByPlayer.set(racer.ownerId, effectivePosition);
    }
  }

  if (lowestByPlayer.size === 0) {
    return [];
  }

  const lowest = Math.min(...lowestByPlayer.values());
  return [...lowestByPlayer.entries()]
    .filter(([, position]) => position === lowest)
    .map(([playerId]) => playerId);
}

function requireRace(state: GameState): RaceState {
  if (!state.currentRace) {
    throw new Error("No active race.");
  }
  return state.currentRace;
}
