import { describe, expect, it } from "vitest";
import {
  createRace,
  requiredRacersPerRace,
  selectRacerForRace
} from "@magical-athlete/game-engine";
import { makeTestGame } from "../helpers/game-state";

describe("race setup", () => {
  it("creates a race and starts it after all standard selections", () => {
    const initial = makeTestGame({
      racersByPlayer: {
        "player-a": ["a1", "a2", "a3", "a4"],
        "player-b": ["b1", "b2", "b3", "b4"],
        "player-c": ["c1", "c2", "c3", "c4"]
      }
    });
    const prepared = createRace({ ...initial, phase: "DRAFTING" }, 1, "player-b");
    expect(prepared.phase).toBe("RACE_PREPARATION");
    expect(prepared.currentRace?.trackId).toBe("mild_mile");

    let state = selectRacerForRace(prepared, "player-a", "a1");
    state = selectRacerForRace(state, "player-b", "b1");
    expect(state.phase).toBe("RACE_PREPARATION");
    state = selectRacerForRace(state, "player-c", "c1");

    expect(state.phase).toBe("RACING");
    expect(state.currentTurnPlayerId).toBe("player-b");
    expect(state.currentRace?.racers).toHaveLength(3);
    expect(state.currentRace?.racers.every((racer) => racer.position === 0)).toBe(true);
    expect(state.players.map((player) => player.usedRacerIds)).toEqual([
      ["a1"],
      ["b1"],
      ["c1"]
    ]);
  });

  it("prevents using a racer twice in a tournament", () => {
    const initial = makeTestGame({
      racersByPlayer: {
        "player-a": ["a1", "a2"],
        "player-b": ["b1", "b2"],
        "player-c": ["c1", "c2"]
      }
    });
    const prepared = createRace({ ...initial, phase: "DRAFTING" }, 1, "player-a");
    const state = selectRacerForRace(prepared, "player-a", "a1");
    const player = state.players.find((candidate) => candidate.id === "player-a")!;
    expect(player.usedRacerIds).toContain("a1");

    const nextRace = {
      ...state,
      phase: "RACE_PREPARATION" as const,
      currentRace: {
        ...state.currentRace!,
        racers: []
      }
    };
    expect(() => selectRacerForRace(nextRace, "player-a", "a1")).toThrow(
      /already been used/
    );
  });

  it("supports two-player and three-player double-racer selection", () => {
    expect(requiredRacersPerRace("TWO_PLAYER")).toBe(2);
    expect(requiredRacersPerRace("THREE_PLAYER_DOUBLE")).toBe(2);

    const twoPlayer = makeTestGame({
      mode: "TWO_PLAYER",
      racersByPlayer: {
        "player-a": ["a1", "a2"],
        "player-b": ["b1", "b2"]
      }
    });
    let state = createRace({ ...twoPlayer, phase: "DRAFTING" }, 1, "player-a");
    state = selectRacerForRace(state, "player-a", "a1");
    state = selectRacerForRace(state, "player-a", "a2");
    state = selectRacerForRace(state, "player-b", "b1");
    expect(state.phase).toBe("RACE_PREPARATION");
    state = selectRacerForRace(state, "player-b", "b2");
    expect(state.phase).toBe("RACING");
    expect(state.currentRace?.racers).toHaveLength(4);

    const threePlayer = makeTestGame({
      mode: "THREE_PLAYER_DOUBLE",
      racersByPlayer: {
        "player-a": ["a1", "a2"],
        "player-b": ["b1", "b2"],
        "player-c": ["c1", "c2"]
      }
    });
    let doubleState = createRace(
      { ...threePlayer, phase: "DRAFTING" },
      1,
      "player-a"
    );
    for (const [playerId, racerIds] of Object.entries({
      "player-a": ["a1", "a2"],
      "player-b": ["b1", "b2"],
      "player-c": ["c1", "c2"]
    })) {
      for (const racerId of racerIds) {
        doubleState = selectRacerForRace(doubleState, playerId, racerId);
      }
    }
    expect(doubleState.phase).toBe("RACING");
    expect(doubleState.currentRace?.racers).toHaveLength(6);
  });
});
