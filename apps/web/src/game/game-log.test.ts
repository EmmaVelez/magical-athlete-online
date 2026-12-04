import { describe, expect, it } from "vitest";
import type {
  EffectLogEntry,
  GameView,
  MovementEvent,
  RacerState,
  RaceState
} from "@magical-athlete/shared";
import { gameLogEntries } from "./game-log";

function racer(instanceId: string, racerId: string, position: number): RacerState {
  return {
    instanceId,
    racerId,
    ownerId: "player-a",
    position,
    tripped: false,
    eliminated: false,
    finished: false,
    activeAbilities: [],
    temporaryModifiers: [],
    temporaryData: {}
  };
}

function race(overrides: Partial<RaceState> = {}): RaceState {
  return {
    raceNumber: 1,
    trackId: "mild_mile",
    racers: [racer("hare", "hare", 2), racer("alchemist", "alchemist", 1)],
    turnOrder: ["player-a"],
    currentTurnIndex: 0,
    activeRacerInstanceId: null,
    placements: [],
    abilityQueue: [],
    movementHistory: [],
    startingPlayerId: "player-a",
    ...overrides
  };
}

function view(currentRace: RaceState | null): Pick<GameView, "currentRace"> {
  return { currentRace };
}

function movement(overrides: Partial<MovementEvent> = {}): MovementEvent {
  return {
    id: "game:movement:4:0",
    racerInstanceId: "hare",
    fromPosition: 2,
    toPosition: 5,
    movementType: "MAIN_MOVE",
    countsAsMove: true,
    countsForPassing: true,
    triggersOnStop: true,
    resolutionChainId: "chain",
    ...overrides
  };
}

function effect(
  sequence: number,
  type: string,
  data: Record<string, unknown>
): EffectLogEntry {
  return { sequence, type, data };
}

describe("gameLogEntries", () => {
  it("is empty before a race exists", () => {
    expect(gameLogEntries(view(null))).toEqual([]);
  });

  it("describes moves and orders them with effects", () => {
    const entries = gameLogEntries(
      view(
        race({
          movementHistory: [movement()],
          effectLog: [
            effect(6, "ABILITY_ACTIVATED", {
              abilityId: "alchemist_transmute_n_scoot",
              ownerRacerId: "alchemist"
            }),
            effect(7, "RACER_TRIPPED", {
              racerId: "hare",
              sourceAbilityId: "banana_the_slip"
            })
          ]
        })
      )
    );

    expect(entries.map((entry) => entry.text)).toEqual([
      "Hare moved 3 spaces (2 → 5).",
      "Alchemist used Transmute 'n' Scoot.",
      "Hare was tripped by The Slip."
    ]);
    expect(entries.map((entry) => entry.tone)).toEqual([
      "move",
      "ability",
      "trip"
    ]);
  });

  it("does not repeat moves that also appear in the effect log", () => {
    const entries = gameLogEntries(
      view(
        race({
          movementHistory: [
            movement({
              id: "game:movement:8:0",
              movementType: "POWER_MOVE",
              sourceAbilityId: "alchemist_transmute_n_scoot",
              fromPosition: 2,
              toPosition: 6
            })
          ],
          effectLog: [
            effect(9, "RACER_MOVED", {
              racerId: "hare",
              fromPosition: 2,
              toPosition: 6
            })
          ]
        })
      )
    );

    expect(entries).toHaveLength(1);
    expect(entries[0]?.text).toBe(
      "Hare moved from 2 to 6 with Transmute 'n' Scoot."
    );
  });

  it("falls back to array order when a movement id has no sequence", () => {
    const entries = gameLogEntries(
      view(
        race({
          movementHistory: [
            movement({ id: "legacy-a", fromPosition: 1, toPosition: 2 }),
            movement({ id: "legacy-b", fromPosition: 2, toPosition: 4 })
          ]
        })
      )
    );

    expect(entries.map((entry) => entry.text)).toEqual([
      "Hare moved 1 space (1 → 2).",
      "Hare moved 2 spaces (2 → 4)."
    ]);
  });

  it("announces finishes and eliminations", () => {
    const entries = gameLogEntries(
      view(
        race({
          effectLog: [
            effect(1, "RACER_ELIMINATED", {
              racerId: "hare",
              sourceAbilityId: "banana_the_slip"
            }),
            effect(2, "RACER_FINISHED", { racerId: "alchemist" })
          ]
        })
      )
    );

    expect(entries.map((entry) => [entry.tone, entry.text])).toEqual([
      ["eliminated", "Hare was eliminated by The Slip."],
      ["finish", "Alchemist reached the finish!"]
    ]);
  });
});