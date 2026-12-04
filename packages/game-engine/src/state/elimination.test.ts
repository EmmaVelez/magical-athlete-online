import { describe, expect, it } from "vitest";
import type { GameState, RacerState } from "@magical-athlete/shared";
import { createInitialGameState } from "./create-game";
import { eliminateRacer, eliminateRacerInGame } from "./elimination";

const racer: RacerState = {
  instanceId: "racer-a",
  racerId: "mouth",
  ownerId: "player-a",
  position: 4,
  tripped: false,
  eliminated: false,
  finished: false,
  activeAbilities: ["mouth_chomp"],
  temporaryModifiers: [],
  temporaryData: {}
};

function stateWithRacer(): GameState {
  const base = createInitialGameState({
    id: "game-test",
    settings: {
      mode: "STANDARD",
      maxPlayers: 3,
      trackSequence: ["mild_mile"],
      scoringTable: [5, 3],
      allowBots: true,
      privateRoom: true,
      expansionSet: "original"
    },
    players: [
      { id: "player-a", name: "Alice", type: "HUMAN" },
      { id: "player-b", name: "Bob", type: "HUMAN" },
      { id: "player-c", name: "Carol", type: "HUMAN" }
    ],
    seed: "elimination-test"
  });
  return {
    ...base,
    currentRace: {
      raceNumber: 1,
      trackId: "mild_mile",
      racers: [racer],
      turnOrder: ["player-a"],
      currentTurnIndex: 0,
      activeRacerInstanceId: null,
      placements: [],
      abilityQueue: [],
      movementHistory: [],
      startingPlayerId: "player-a"
    }
  };
}

describe("elimination", () => {
  it("marks a racer eliminated and clears active abilities", () => {
    const eliminated = eliminateRacer(racer);
    expect(eliminated.eliminated).toBe(true);
    expect(eliminated.activeAbilities).toEqual([]);
    expect(racer.eliminated).toBe(false);
  });

  it("updates the authoritative race state immutably", () => {
    const state = stateWithRacer();
    const result = eliminateRacerInGame(state, "racer-a");
    expect(result.currentRace?.racers[0]?.eliminated).toBe(true);
    expect(state.currentRace?.racers[0]?.eliminated).toBe(false);
  });

  it("rejects unknown racer instances", () => {
    expect(() => eliminateRacerInGame(stateWithRacer(), "missing")).toThrow(
      /Racer instance not found/
    );
  });
});
