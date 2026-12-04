import { describe, expect, it } from "vitest";
import {
  AbilityEngine,
  CentralMovementEngine,
  createDefaultAbilityRegistry,
  createRace,
  moveActiveRacer,
  rollMainMove,
  selectRacerForRace
} from "@magical-athlete/game-engine";
import type { GameState, RacerState } from "@magical-athlete/shared";
import { makeTestGame, makeTestTrack, prepareRace } from "../helpers/game-state";

const track = makeTestTrack("mild_mile", 10);
const engine = new AbilityEngine(createDefaultAbilityRegistry());
const ability = {
  engine,
  track,
  autoActivateOptional: true,
  random: scriptedRolls([1])
};
const movement = new CentralMovementEngine();

function event(
  type: string,
  data: Record<string, unknown>,
  actorRacerId?: string
) {
  return {
    id: `test-event-${type}`,
    type,
    data,
    ...(actorRacerId === undefined ? {} : { actorRacerId }),
    resolutionChainId: "test-chain"
  };
}

function makeState(racers: RacerState[]): GameState {
  const base = makeTestGame();
  return {
    ...base,
    phase: "RACING",
    currentTurnPlayerId: "player-a",
    currentRace: {
      raceNumber: 1,
      trackId: "mild_mile",
      racers,
      turnOrder: ["player-a", "player-b", "player-c"],
      currentTurnIndex: 0,
      activeRacerInstanceId: null,
      placements: [],
      abilityQueue: [],
      movementHistory: [],
      startingPlayerId: "player-a",
      turnsTakenByPlayerId: {
        "player-a": 0,
        "player-b": 0,
        "player-c": 0
      }
    }
  };
}

function racer(
  instanceId: string,
  racerId: string,
  position: number,
  ownerId = "player-a",
  extra: Partial<RacerState> = {}
): RacerState {
  return {
    instanceId,
    racerId,
    ownerId,
    position,
    tripped: false,
    eliminated: false,
    finished: false,
    activeAbilities: [],
    temporaryModifiers: [],
    temporaryData: {},
    ...extra
  };
}

function positionOf(state: GameState, instanceId: string): number | undefined {
  return state.currentRace?.racers.find(
    (candidate) => candidate.instanceId === instanceId
  )?.position;
}

function racerOf(state: GameState, instanceId: string): RacerState | undefined {
  return state.currentRace?.racers.find(
    (candidate) => candidate.instanceId === instanceId
  );
}

function scriptedRolls(faces: number[]) {
  let index = 0;
  return {
    nextUint32: () => faces[Math.min(index++, faces.length - 1)]! - 1,
    serialize: () => "1.2.3.4"
  };
}

describe("ability interactions", () => {
  it("applies the Banana's trip and the Duelist's duel in one move", () => {
    const state = makeState([
      racer("mover", "nobody", 0),
      racer("banana", "banana", 2, "player-b"),
      racer("duelist", "duelist", 4, "player-c")
    ]);

    const rolled = rollMainMove(state, scriptedRolls([4]), "mover", {
      ...ability,
      random: scriptedRolls([6, 1])
    });
    const moved = moveActiveRacer(rolled.state, track, undefined, {
      ...ability,
      random: scriptedRolls([6, 1])
    });

    expect(racerOf(moved.state, "mover")?.tripped).toBe(true);
    const duelist = positionOf(moved.state, "duelist");
    const movedMover = positionOf(moved.state, "mover");
    expect(
      (duelist === 6 && movedMover === 4) ||
        (duelist === 4 && movedMover === 6)
    ).toBe(true);
  });

  it("does not trip a racer warped past the Banana by the Hypnotist", () => {
    const state = makeState([
      racer("hypno", "hypnotist", 5),
      racer("banana", "banana", 3, "player-b"),
      racer("target", "nobody", 1, "player-c")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_TURN_STARTED", { racerId: "hypno" }, "hypno"),
      {
        ...ability,
        autoActivateOptional: false,
        decide: () => ({
          activate: true,
          parameters: { targetRacerId: "target" }
        })
      }
    );

    expect(positionOf(result.state, "target")).toBe(5);
    expect(racerOf(result.state, "target")?.tripped).toBe(false);
  });

  it("leaves the Lackey's bonus movement alone while Gunk slows main moves", () => {
    const state = makeState([
      racer("gunk", "gunk", 3, "player-b"),
      racer("lackey", "lackey", 2),
      racer("roller", "nobody", 4, "player-c")
    ]);

    const result = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "roller", roll: 6 }, "roller"),
      ability
    );

    expect(positionOf(result.state, "lackey")).toBe(4);
    expect(engine.getMainMoveModifier(result.state, "roller", ability)).toBe(-1);
  });

  it("adds Coach's bonus on top of Legs' fixed move", () => {
    const state = makeState([
      racer("coach", "coach", 2, "player-b"),
      racer("legs", "legs", 2)
    ]);

    const result = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "legs" }, "legs"),
      ability
    );

    expect(result.state.currentRace?.mainMoveOverride).toBe(5);
    expect(
      engine.getMainMoveAmount(result.state, "legs", 5, ability)
    ).toBe(6);
  });

  it("moves the Scoocher when a Dicemonger reroll moves the Dicemonger", () => {
    const state = makeState([
      racer("dicemonger", "dicemonger", 3, "player-b"),
      racer("scoocher", "scoocher", 2, "player-c"),
      racer("roller", "nobody", 3)
    ]);

    const result = engine.processEvent(
      state,
      event("DIE_REROLLED", { rollerRacerId: "roller", roll: 4 }, "roller"),
      ability
    );

    expect(positionOf(result.state, "dicemonger")).toBe(4);
    expect(positionOf(result.state, "scoocher")).toBe(3);
  });

  it("moves the Scoocher for each racer the Leaptoad jumps over", () => {
    const state = makeState([
      racer("leaptoad", "leaptoad", 0),
      racer("scoocher", "scoocher", 1, "player-c"),
      racer("one", "nobody", 4, "player-b"),
      racer("two", "nobody", 5, "player-b")
    ]);
    const moved = movement.move(
      state,
      {
        racerInstanceId: "leaptoad",
        amount: 4,
        movementType: "MAIN_MOVE",
        countsAsMove: true,
        countsForPassing: true,
        triggersOnStop: true,
        skipOccupiedSpaces: true,
        resolutionChainId: "chain"
      },
      { track }
    );

    const result = engine.processMovementResult(
      moved.state,
      moved,
      event("MAIN_MOVE_RESOLVED", { racerId: "leaptoad" }, "leaptoad"),
      ability
    );

    expect(positionOf(result.state, "leaptoad")).toBe(6);
    expect(positionOf(result.state, "scoocher")).toBe(3);
  });

  it("moves the Scoocher when the Suckerfish follows another racer", () => {
    const state = makeState([
      racer("fish", "suckerfish", 3, "player-b"),
      racer("scoocher", "scoocher", 1, "player-c"),
      racer("mover", "nobody", 3)
    ]);
    const moved = movement.move(
      state,
      {
        racerInstanceId: "mover",
        amount: 2,
        movementType: "MAIN_MOVE",
        countsAsMove: true,
        countsForPassing: true,
        triggersOnStop: true,
        resolutionChainId: "chain"
      },
      { track }
    );

    const result = engine.processMovementResult(
      moved.state,
      moved,
      event("MAIN_MOVE_RESOLVED", { racerId: "mover" }, "mover"),
      ability
    );

    expect(positionOf(result.state, "fish")).toBe(5);
    expect(positionOf(result.state, "scoocher")).toBe(2);
  });

  it("offers the Duelist only one duel when an arrow chain reaches its space", () => {
    const arrowTrack = {
      ...track,
      spaces: track.spaces.map((space) =>
        space.index === 2
          ? { ...space, type: "ARROW" as const, arrowDelta: 3 }
          : space
      )
    };
    const state = makeState([
      racer("mover", "nobody", 0),
      racer("duelist", "duelist", 5, "player-b")
    ]);
    const moved = movement.move(
      state,
      {
        racerInstanceId: "mover",
        amount: 2,
        movementType: "MAIN_MOVE",
        countsAsMove: true,
        countsForPassing: true,
        triggersOnStop: true,
        resolutionChainId: "chain"
      },
      { track: arrowTrack }
    );

    const result = engine.processMovementResult(
      moved.state,
      moved,
      event("MAIN_MOVE_RESOLVED", { racerId: "mover" }, "mover"),
      { ...ability, track: arrowTrack, random: scriptedRolls([6, 1]) }
    );

    const duels = result.triggers.filter(
      (trigger) => trigger.abilityId === "duelist_duel"
    );
    expect(duels).toHaveLength(1);
    expect(positionOf(result.state, "duelist")).toBe(7);
    expect(positionOf(result.state, "mover")).toBe(5);
  });

  it("lets a Duelist win the race from one space away", () => {
    const state = makeState([
      racer("duelist", "duelist", 9),
      racer("other", "nobody", 9, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACERS_SHARE_SPACE", { racerIds: ["duelist", "other"] }),
      { ...ability, random: scriptedRolls([6, 1]) }
    );

    expect(result.state.currentRace?.placements).toHaveLength(1);
    const winner = result.state.currentRace?.placements[0]?.racerInstanceId;
    expect(winner).toBe("duelist");
    expect(racerOf(result.state, "duelist")?.finished).toBe(true);
  });

  it("removes one point for each six Sisyphus rolls", () => {
    const base = makeState([racer("sisyphus", "sisyphus", 4)]);
    const state: GameState = {
      ...base,
      players: base.players.map((player) =>
        player.id === "player-a" ? { ...player, score: 2 } : player
      )
    };

    const first = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "sisyphus", roll: 6 }, "sisyphus"),
      ability
    );
    expect(positionOf(first.state, "sisyphus")).toBe(0);
    expect(first.state.players[0]?.score).toBe(1);

    const second = engine.processEvent(
      first.state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "sisyphus", roll: 6 }, "sisyphus"),
      ability
    );
    expect(positionOf(second.state, "sisyphus")).toBe(0);
    expect(second.state.players[0]?.score).toBe(0);
  });

  it("resolves Egg and Twin before the race starts", () => {
    const base = makeTestGame({
      racersByPlayer: {
        "player-a": ["egg"],
        "player-b": ["twin"],
        "player-c": ["nobody"]
      }
    });
    let state: GameState = { ...base, phase: "DRAFTING" };
    state = createRace(state, 1, "player-a");
    state = selectRacerForRace(state, "player-a", "egg");
    state = selectRacerForRace(state, "player-b", "twin");
    state = selectRacerForRace(state, "player-c", "nobody", {
      engine,
      track,
      random: scriptedRolls([1]),
      decide: (trigger) => {
        if (trigger.abilityId === "egg_scramble") {
          return {
            activate: true,
            parameters: { chosenRacerId: "hare" }
          };
        }
        if (trigger.abilityId === "twin_double_dip") {
          return {
            activate: true,
            parameters: { chosenRacerId: "gunk" }
          };
        }
        return false;
      }
    });

    expect(state.phase).toBe("RACING");
    const egg = state.currentRace?.racers.find(
      (candidate) => candidate.racerId === "egg"
    );
    const twin = state.currentRace?.racers.find(
      (candidate) => candidate.racerId === "twin"
    );
    expect(egg?.activeAbilities).toContain("hare_hubris");
    expect(twin?.activeAbilities).toContain("gunk_goop_em");
  });

  it("does not move a racer that would overshoot a Stickler's exact finish", () => {
    const initial = makeTestGame({
      racersByPlayer: {
        "player-a": ["a1"],
        "player-b": ["b1"],
        "player-c": ["c1"]
      }
    });
    const race = prepareRace(initial, 1, "player-a", {
      "player-a": ["a1"],
      "player-b": ["b1"],
      "player-c": ["c1"]
    });
    const state: GameState = {
      ...race,
      currentRace: {
        ...race.currentRace!,
        racers: race.currentRace!.racers.map((candidate) =>
          candidate.ownerId === "player-a"
            ? { ...candidate, position: 8 }
            : candidate.ownerId === "player-b"
              ? {
                  ...candidate,
                  racerId: "stickler",
                  activeAbilities: ["stickler_actually"]
                }
              : candidate
        )
      }
    };
    const moverId = state.currentRace!.racers.find(
      (candidate) => candidate.ownerId === "player-a"
    )!.instanceId;

    const rolled = rollMainMove(state, scriptedRolls([5]), moverId, ability);
    const moved = moveActiveRacer(rolled.state, track, undefined, ability);

    expect(positionOf(moved.state, moverId)).toBe(8);
    expect(moved.state.currentRace?.placements).toHaveLength(0);
  });
});
