import { describe, expect, it } from "vitest";
import {
  endTurn,
  moveActiveRacer,
  rollMainMove,
  SeededRandomSource
} from "@magical-athlete/game-engine";
import { makeTestGame, makeTestTrack, prepareRace } from "../helpers/game-state";

const track = makeTestTrack("mild_mile", 10);

function racingState() {
  const initial = makeTestGame({
    racersByPlayer: {
      "player-a": ["a1"],
      "player-b": ["b1"],
      "player-c": ["c1"]
    }
  });
  return prepareRace(initial, 1, "player-a", {
    "player-a": ["a1"],
    "player-b": ["b1"],
    "player-c": ["c1"]
  });
}

describe("standard turn manager", () => {
  it("rolls a d6 and records random state", () => {
    const state = racingState();
    const random = new SeededRandomSource("turn-roll");
    const result = rollMainMove(state, random);

    expect(result.skipped).toBe(false);
    expect(result.roll?.result).toBeGreaterThanOrEqual(1);
    expect(result.roll?.result).toBeLessThanOrEqual(6);
    expect(result.state.currentRace?.lastRoll).toBe(result.roll?.result);
    expect(result.state.currentRace?.turnStage).toBe("AWAITING_MOVE");
    expect(result.state.random.rollCount).toBe(1);
    expect(result.state.random.state).toBe(random.serialize());
  });

  it("moves the active racer by the roll and advances clockwise", () => {
    const state = racingState();
    const random = new SeededRandomSource("turn-move");
    const rolled = rollMainMove(state, random);
    const roll = rolled.roll!.result;
    const moved = moveActiveRacer(rolled.state, track);
    const racer = moved.state.currentRace?.racers.find(
      (candidate) => candidate.ownerId === "player-a"
    );

    expect(racer?.position).toBe(roll);
    expect(moved.state.currentRace?.turnStage).toBe("TURN_COMPLETE");

    const next = endTurn(moved.state);
    expect(next.currentTurnPlayerId).toBe("player-b");
    expect(next.currentRace?.turnStage).toBe("AWAITING_ROLL");
    expect(next.currentRace?.activeRacerInstanceId).toBeNull();
  });

  it("skips a tripped racer's main move without rolling, then recovers", () => {
    const state = racingState();
    const tripped = {
      ...state,
      currentRace: {
        ...state.currentRace!,
        racers: state.currentRace!.racers.map((racer) =>
          racer.ownerId === "player-a" ? { ...racer, tripped: true } : racer
        )
      }
    };
    const random = new SeededRandomSource("trip-turn");
    const result = rollMainMove(tripped, random);

    expect(result.skipped).toBe(true);
    expect(result.reason).toBe("TRIPPED");
    expect(result.roll).toBeNull();
    expect(result.state.random.rollCount).toBe(0);
    expect(
      result.state.currentRace?.racers.find(
        (racer) => racer.ownerId === "player-a"
      )?.tripped
    ).toBe(false);
    expect(result.state.currentRace?.turnStage).toBe("TURN_COMPLETE");
  });

  it("rejects moving before rolling and ending before resolution", () => {
    const state = racingState();
    expect(() => moveActiveRacer(state, track)).toThrow(/No rolled main move/);
    expect(() => endTurn(state)).toThrow(/cannot be ended/);
  });

  it("ends the race when the second racer finishes", () => {
    const state = racingState();
    const racers = state.currentRace!.racers.map((racer) => ({
      ...racer,
      position: 9
    }));
    const firstMove = moveActiveRacer(
      {
        ...state,
        currentRace: {
          ...state.currentRace!,
          racers,
          activeRacerInstanceId: racers.find(
            (racer) => racer.ownerId === "player-a"
          )!.instanceId,
          turnStage: "AWAITING_MOVE",
          lastRoll: 1
        }
      },
      track
    );

    expect(firstMove.state.phase).toBe("RACING");
    expect(firstMove.state.currentRace?.placements).toHaveLength(1);

    const secondTurn = endTurn(firstMove.state);
    const secondRacer = secondTurn.currentRace!.racers.find(
      (racer) => racer.ownerId === "player-b"
    )!;
    const secondMove = moveActiveRacer(
      {
        ...secondTurn,
        currentRace: {
          ...secondTurn.currentRace!,
          activeRacerInstanceId: secondRacer.instanceId,
          turnStage: "AWAITING_MOVE",
          lastRoll: 1
        }
      },
      track
    );

    expect(secondMove.state.phase).toBe("RACE_COMPLETE");
    expect(secondMove.state.currentRace?.placements).toHaveLength(2);
  });
});
