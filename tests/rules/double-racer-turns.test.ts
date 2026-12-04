import { describe, expect, it } from "vitest";
import {
  endTurn,
  moveActiveRacer,
  rollMainMove,
  SeededRandomSource
} from "@magical-athlete/game-engine";
import type { GameState } from "@magical-athlete/shared";
import { makeTestGame, makeTestTrack, prepareRace } from "../helpers/game-state";

const track = makeTestTrack("mild_mile", 10);

function racerInstanceId(
  state: GameState,
  ownerId: string,
  racerId: string
): string {
  const racer = state.currentRace?.racers.find(
    (candidate) =>
      candidate.ownerId === ownerId && candidate.racerId === racerId
  );
  if (!racer) throw new Error(`Missing ${ownerId}/${racerId}`);
  return racer.instanceId;
}

function threePlayerDoubleRace(): GameState {
  const initial = makeTestGame({
    mode: "THREE_PLAYER_DOUBLE",
    racersByPlayer: {
      "player-a": ["a1", "a2"],
      "player-b": ["b1", "b2"],
      "player-c": ["c1", "c2"]
    }
  });
  return prepareRace(initial, 1, "player-a", {
    "player-a": ["a1", "a2"],
    "player-b": ["b1", "b2"],
    "player-c": ["c1", "c2"]
  });
}

function twoPlayerRace(): GameState {
  const initial = makeTestGame({
    mode: "TWO_PLAYER",
    racersByPlayer: {
      "player-a": ["a1", "a2"],
      "player-b": ["b1", "b2"]
    }
  });
  return prepareRace(initial, 1, "player-a", {
    "player-a": ["a1", "a2"],
    "player-b": ["b1", "b2"]
  });
}

describe("three-player double-racer turns", () => {
  it("activates both racers before passing clockwise", () => {
    let state = threePlayerDoubleRace();
    const random = new SeededRandomSource("three-double-turns");

    expect(() => rollMainMove(state, random)).toThrow(/Select which racer/);

    state = rollMainMove(
      state,
      random,
      racerInstanceId(state, "player-a", "a1")
    ).state;
    state = moveActiveRacer(state, track).state;
    state = endTurn(state);

    expect(state.currentTurnPlayerId).toBe("player-a");
    expect(state.currentRace?.activatedRacerIds).toHaveLength(1);
    expect(state.currentRace?.turnsTakenByPlayerId?.["player-a"]).toBe(0);

    state = rollMainMove(
      state,
      random,
      racerInstanceId(state, "player-a", "a2")
    ).state;
    state = moveActiveRacer(state, track).state;
    state = endTurn(state);

    expect(state.currentTurnPlayerId).toBe("player-b");
    expect(state.currentRace?.activatedRacerIds).toEqual([]);
    expect(state.currentRace?.turnsTakenByPlayerId?.["player-a"]).toBe(1);
  });
});

describe("two-player turns", () => {
  it("activates one racer on each player's first turn and both thereafter", () => {
    let state = twoPlayerRace();
    const random = new SeededRandomSource("two-player-turns");

    state = rollMainMove(
      state,
      random,
      racerInstanceId(state, "player-a", "a1")
    ).state;
    state = moveActiveRacer(state, track).state;
    state = endTurn(state);
    expect(state.currentTurnPlayerId).toBe("player-b");
    expect(state.currentRace?.turnsTakenByPlayerId?.["player-a"]).toBe(1);

    state = rollMainMove(
      state,
      random,
      racerInstanceId(state, "player-b", "b1")
    ).state;
    state = moveActiveRacer(state, track).state;
    state = endTurn(state);
    expect(state.currentTurnPlayerId).toBe("player-a");
    expect(state.currentRace?.turnsTakenByPlayerId?.["player-b"]).toBe(1);

    state = rollMainMove(
      state,
      random,
      racerInstanceId(state, "player-a", "a2")
    ).state;
    state = moveActiveRacer(state, track).state;
    state = endTurn(state);
    expect(state.currentTurnPlayerId).toBe("player-a");
    expect(state.currentRace?.turnsTakenByPlayerId?.["player-a"]).toBe(1);

    state = rollMainMove(
      state,
      random,
      racerInstanceId(state, "player-a", "a1")
    ).state;
    state = moveActiveRacer(state, track).state;
    state = endTurn(state);
    expect(state.currentTurnPlayerId).toBe("player-b");
    expect(state.currentRace?.turnsTakenByPlayerId?.["player-a"]).toBe(2);
  });
});
