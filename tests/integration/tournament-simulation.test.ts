import { describe, expect, it } from "vitest";
import {
  advanceToNextRace,
  completeRace,
  createRace,
  endTurn,
  finalizeTournament,
  moveActiveRacer,
  requiredRacersPerRace,
  rollMainMove,
  SeededRandomSource,
  selectRacerForRace
} from "@magical-athlete/game-engine";
import type { GameMode, GameState } from "@magical-athlete/shared";
import { makeTestGame, makeTestTrack } from "../helpers/game-state";

const track = makeTestTrack("mild_mile", 10);

function chooseRacerToActivate(state: GameState): string | undefined {
  const race = state.currentRace!;
  const activated = race.activatedRacerIds ?? [];
  return race.racers.find(
    (racer) =>
      racer.ownerId === state.currentTurnPlayerId &&
      !racer.eliminated &&
      !racer.finished &&
      !activated.includes(racer.instanceId)
  )?.instanceId;
}

function playTournament(mode: GameMode, seed: string): GameState {
  const random = new SeededRandomSource(seed);
  const racersPerPlayer = mode === "STANDARD" ? 4 : 8;
  const playerIds =
    mode === "TWO_PLAYER"
      ? ["player-a", "player-b"]
      : ["player-a", "player-b", "player-c"];
  const racersByPlayer = Object.fromEntries(
    playerIds.map((playerId, playerIndex) => [
      playerId,
      Array.from(
        { length: racersPerPlayer },
        (_, racerIndex) => `${playerIndex}-${racerIndex}`
      )
    ])
  );

  let state = makeTestGame({ mode, playerIds, racersByPlayer });
  state = { ...state, phase: "DRAFTING" };

  for (let raceNumber = 1; raceNumber <= 4; raceNumber += 1) {
    state =
      raceNumber === 1
        ? createRace(state, 1, "player-a")
        : advanceToNextRace(state, random);

    const selectionsPerPlayer = requiredRacersPerRace(mode);
    for (const player of state.players) {
      const available = player.racers.filter(
        (racerId) => !player.usedRacerIds.includes(racerId)
      );
      for (const racerId of available.slice(0, selectionsPerPlayer)) {
        state = selectRacerForRace(state, player.id, racerId);
      }
    }

    expect(state.phase).toBe("RACING");
    let turnGuard = 0;
    while (state.phase === "RACING") {
      const rolled = rollMainMove(
        state,
        random,
        chooseRacerToActivate(state)
      );
      state = rolled.state;
      if (!rolled.skipped) {
        state = moveActiveRacer(state, track).state;
      }
      if (state.phase === "RACING") {
        state = endTurn(state);
      }
      turnGuard += 1;
      if (turnGuard > 2_000) {
        throw new Error(`${mode} tournament simulation exceeded turn guard.`);
      }
    }

    expect(state.phase).toBe("RACE_COMPLETE");
    state = completeRace(state);
    expect(state.phase).toBe(raceNumber < 4 ? "NEXT_RACE" : "FINAL_SCORING");
  }

  return finalizeTournament(state).state;
}

describe("automated tournaments", () => {
  for (const mode of [
    "STANDARD",
    "TWO_PLAYER",
    "THREE_PLAYER_DOUBLE"
  ] as const) {
    it(`plays four complete ${mode} races without a browser or abilities`, () => {
      const state = playTournament(mode, `${mode}-tournament-seed`);

      expect(state.phase).toBe("GAME_COMPLETE");
      expect(state.tournament.raceResults).toHaveLength(4);
      expect(state.tournament.winnerIds?.length).toBeGreaterThan(0);
      const expectedUsed = mode === "STANDARD" ? 4 : 8;
      for (const player of state.players) {
        expect(player.usedRacerIds).toHaveLength(expectedUsed);
        expect(new Set(player.usedRacerIds).size).toBe(expectedUsed);
      }
    });

    it(`is reproducible for ${mode} from the same seed`, () => {
      const first = playTournament(mode, `${mode}-repeatable`);
      const second = playTournament(mode, `${mode}-repeatable`);

      expect(first.players.map((player) => player.score)).toEqual(
        second.players.map((player) => player.score)
      );
      expect(first.tournament.winnerIds).toEqual(second.tournament.winnerIds);
      expect(first.tournament.raceResults).toEqual(second.tournament.raceResults);
    });
  }
});
