import { describe, expect, it } from "vitest";
import {
  AbilityEngine,
  createDefaultAbilityRegistry,
  endTurn,
  moveActiveRacer,
  rollMainMove
} from "@magical-athlete/game-engine";
import type { GameState, RacerState } from "@magical-athlete/shared";
import { makeTestGame, makeTestTrack, prepareRace } from "../helpers/game-state";

const track = makeTestTrack("mild_mile", 20);
const engine = new AbilityEngine(createDefaultAbilityRegistry());
const ability = { engine, track, autoActivateOptional: true };

/** Returns a random source that always rolls the requested die face. */
function fixedRoll(face: number) {
  return {
    nextUint32: () => face - 1,
    serialize: () => "1.2.3.4"
  };
}

/** Returns a random source that replays a fixed sequence of die faces. */
function scriptedRolls(faces: number[]) {
  let index = 0;
  return {
    nextUint32: () => faces[Math.min(index++, faces.length - 1)]! - 1,
    serialize: () => "1.2.3.4"
  };
}

function racingState(): GameState {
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

function idOf(state: GameState, playerId: string): string {
  const found = state.currentRace?.racers.find(
    (racer) => racer.ownerId === playerId
  );
  if (!found) throw new Error(`Missing racer for ${playerId}`);
  return found.instanceId;
}

function patchRacers(
  state: GameState,
  patches: Record<string, Partial<RacerState>>
): GameState {
  return {
    ...state,
    currentRace: {
      ...state.currentRace!,
      racers: state.currentRace!.racers.map((racer) => ({
        ...racer,
        ...patches[racer.instanceId]
      }))
    }
  };
}

function racer(state: GameState, instanceId: string): RacerState {
  const found = state.currentRace?.racers.find(
    (candidate) => candidate.instanceId === instanceId
  );
  if (!found) throw new Error(`Missing racer ${instanceId}`);
  return found;
}

describe("turn manager ability integration", () => {
  it("runs the Hare's start-of-turn skip when alone in the lead", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const b = idOf(base, "player-b");
    const state = patchRacers(base, {
      [a]: {
        racerId: "hare",
        position: 5,
        activeAbilities: ["hare_hubris", "hare_hubris_skip"]
      },
      [b]: { position: 2 }
    });

    const result = rollMainMove(state, fixedRoll(3), a, ability);

    expect(result.skipped).toBe(true);
    expect(result.reason).toBe("ABILITY_SKIPPED");
    expect(result.state.currentRace?.turnStage).toBe("TURN_COMPLETE");
  });

  it("moves the Lackey before the rolling racer moves", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const b = idOf(base, "player-b");
    const state = patchRacers(base, {
      [b]: {
        racerId: "lackey",
        position: 2,
        activeAbilities: ["lackey_very_good_sire"]
      }
    });

    const rolled = rollMainMove(state, fixedRoll(6), a, ability);

    expect(rolled.roll?.result).toBe(6);
    expect(racer(rolled.state, b).position).toBe(4);
    expect(racer(rolled.state, a).position).toBe(0);
  });

  it("lets Legs skip the roll and move 5", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const state = patchRacers(base, {
      [a]: { racerId: "legs", activeAbilities: ["legs_jog"] }
    });

    const rolled = rollMainMove(state, fixedRoll(3), a, ability);
    expect(rolled.roll).toBeNull();
    expect(rolled.state.currentRace?.mainMoveOverride).toBe(5);
    expect(rolled.state.random.rollCount).toBe(0);

    const moved = moveActiveRacer(rolled.state, track, undefined, ability);
    expect(racer(moved.state, a).position).toBe(5);
  });

  it("applies Gunk's -1 to another racer's main move", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const b = idOf(base, "player-b");
    const state = patchRacers(base, {
      [b]: {
        racerId: "gunk",
        position: 4,
        activeAbilities: ["gunk_goop_em"]
      }
    });

    const rolled = rollMainMove(state, fixedRoll(6), a, ability);
    const moved = moveActiveRacer(rolled.state, track, undefined, ability);

    expect(racer(moved.state, a).position).toBe(5);
  });

  it("applies the Hare's +2 to its own main move", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const state = patchRacers(base, {
      [a]: {
        racerId: "hare",
        position: 0,
        activeAbilities: ["hare_hubris"]
      }
    });

    const rolled = rollMainMove(state, fixedRoll(3), a, ability);
    const moved = moveActiveRacer(rolled.state, track, undefined, ability);

    expect(racer(moved.state, a).position).toBe(5);
  });

  it("gives Coach's +1 to every racer sharing Coach's space", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const b = idOf(base, "player-b");
    const state = patchRacers(base, {
      [a]: {
        racerId: "coach",
        position: 0,
        activeAbilities: ["coach_good_hustle"]
      },
      [b]: { position: 0 }
    });

    const rolled = rollMainMove(state, fixedRoll(1), a, ability);
    const moved = moveActiveRacer(rolled.state, track, undefined, ability);

    expect(racer(moved.state, a).position).toBe(2);
  });

  it("trips the racer that passes the Banana during a main move", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const b = idOf(base, "player-b");
    const state = patchRacers(base, {
      [b]: {
        racerId: "banana",
        position: 2,
        activeAbilities: ["banana_the_slip"]
      }
    });

    const rolled = rollMainMove(state, fixedRoll(6), a, ability);
    const moved = moveActiveRacer(rolled.state, track, undefined, ability);

    expect(racer(moved.state, a).tripped).toBe(true);
    expect(racer(moved.state, a).position).toBe(6);
  });

  it("moves the Heckler when a turn ends close to where it started", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const b = idOf(base, "player-b");
    const state = patchRacers(base, {
      [b]: {
        racerId: "heckler",
        position: 3,
        activeAbilities: ["heckler_schadenfreude"]
      }
    });

    const rolled = rollMainMove(state, fixedRoll(1), a, ability);
    const moved = moveActiveRacer(rolled.state, track, undefined, ability);

    expect(racer(moved.state, b).position).toBe(5);
  });

  it("sends the turn to the Skipper after anyone rolls a 1", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const c = idOf(base, "player-c");
    const state = patchRacers(base, {
      [c]: {
        racerId: "skipper",
        position: 3,
        activeAbilities: ["skipper_salty_dog"]
      }
    });

    const rolled = rollMainMove(state, fixedRoll(1), a, ability);
    const moved = moveActiveRacer(rolled.state, track, undefined, ability);
    expect(moved.state.currentRace?.nextPlayerIdOverride).toBe("player-c");

    const next = endTurn(moved.state);
    expect(next.currentTurnPlayerId).toBe("player-c");
    expect(next.currentRace?.nextPlayerIdOverride).toBeNull();
  });

  it("leaves unrelated games unchanged when no ability context is supplied", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const state = patchRacers(base, {
      [a]: {
        racerId: "hare",
        position: 5,
        activeAbilities: ["hare_hubris_skip"]
      }
    });

    const rolled = rollMainMove(state, fixedRoll(3), a);
    expect(rolled.skipped).toBe(false);
    expect(rolled.state.currentRace?.turnStage).toBe("AWAITING_MOVE");
  });

  it("lets the Leaptoad skip occupied spaces on its main move", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const b = idOf(base, "player-b");
    const state = patchRacers(base, {
      [a]: {
        racerId: "leaptoad",
        activeAbilities: ["leaptoad_jumpfrog"]
      },
      [b]: { position: 3 }
    });

    const rolled = rollMainMove(state, fixedRoll(3), a, ability);
    const moved = moveActiveRacer(rolled.state, track, undefined, ability);

    expect(racer(moved.state, a).position).toBe(4);
    expect(racer(moved.state, b).position).toBe(3);
  });

  it("rerolls the Magician twice and uses the last roll", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const state = patchRacers(base, {
      [a]: {
        racerId: "magician",
        activeAbilities: ["magician_flop_flip_poof"]
      }
    });

    const rolled = rollMainMove(
      state,
      scriptedRolls([3, 5, 2]),
      a,
      { ...ability, decide: () => true }
    );

    expect(rolled.state.random.rollCount).toBe(3);
    expect(rolled.state.currentRace?.lastRoll).toBe(2);

    const moved = moveActiveRacer(rolled.state, track, undefined, ability);
    expect(racer(moved.state, a).position).toBe(2);
  });

  it("does not reroll the Magician when the chance is declined", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const state = patchRacers(base, {
      [a]: {
        racerId: "magician",
        activeAbilities: ["magician_flop_flip_poof"]
      }
    });

    const rolled = rollMainMove(
      state,
      scriptedRolls([4, 1, 1]),
      a,
      { ...ability, decide: () => false }
    );

    expect(rolled.state.random.rollCount).toBe(1);
    expect(rolled.state.currentRace?.lastRoll).toBe(4);
  });

  it("grants Genius another turn after a correct prediction", () => {
    const base = racingState();
    const a = idOf(base, "player-a");
    const state = patchRacers(base, {
      [a]: { racerId: "genius" }
    });

    const rolled = rollMainMove(state, fixedRoll(3), a, {
      ...ability,
      autoActivateOptional: false,
      decide: (trigger) =>
        trigger.abilityId === "genius_think_good"
          ? { activate: true, parameters: { prediction: 3 } }
          : false
    });

    expect(rolled.state.currentRace?.extraTurnPlayerId).toBe("player-a");

    const moved = moveActiveRacer(rolled.state, track, undefined, ability);
    const next = endTurn(moved.state);
    expect(next.currentTurnPlayerId).toBe("player-a");
  });
});
