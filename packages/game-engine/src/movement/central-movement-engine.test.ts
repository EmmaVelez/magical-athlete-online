import { describe, expect, it } from "vitest";
import type { TrackDefinition, TrackSpace } from "@magical-athlete/game-data";
import type { GameState, RacerState } from "@magical-athlete/shared";
import { createInitialGameState } from "../state/create-game";
import { CentralMovementEngine } from "./central-movement-engine";
import type { MovementRequest } from "./types";

const spaces: TrackSpace[] = Array.from({ length: 11 }, (_, index) => ({
  index,
  type: index === 0 ? "START" : index === 10 ? "FINISH" : "NORMAL"
}));

const testTrack: TrackDefinition = {
  id: "mild_mile",
  name: "Mild Mile",
  spaces,
  corners: [5],
  finishPosition: 10,
  layout: {
    coordinateSystem: "SVG_VIEWBOX",
    viewBox: "0 0 100 100",
    spaceCoordinates: []
  },
  verificationStatus: "VERIFIED",
  enabled: true,
  sourceNotes: ["Synthetic test track; not original board geometry."]
};

const whirlTrack: TrackDefinition = {
  ...testTrack,
  spaces: spaces.map((space) =>
    space.index === 4
      ? { ...space, type: "WHIRL" as const, warpTo: 6 }
      : space.index === 6
        ? { ...space, type: "WHIRL" as const, warpTo: 4 }
        : space
  )
};

function makeRacer(
  instanceId: string,
  position: number,
  ownerId = "player-a",
  extra: Partial<RacerState> = {}
): RacerState {
  return {
    instanceId,
    racerId: `racer-${instanceId}`,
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

function makeState(racers: RacerState[]): GameState {
  const base = createInitialGameState({
    id: "game-test",
    settings: {
      mode: "STANDARD",
      maxPlayers: 3,
      trackSequence: ["mild_mile", "wild_wilds", "mild_mile", "wild_wilds"],
      scoringTable: [5, 3, 2, 1],
      allowBots: true,
      privateRoom: true,
      expansionSet: "original"
    },
    players: [
      { id: "player-a", name: "Alice", type: "HUMAN" },
      { id: "player-b", name: "Bob", type: "HUMAN" },
      { id: "player-c", name: "Carol", type: "HUMAN" }
    ],
    seed: "movement-test"
  });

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
      startingPlayerId: "player-a"
    }
  };
}

function request(overrides: Partial<MovementRequest> = {}): MovementRequest {
  return {
    racerInstanceId: "a",
    amount: 3,
    movementType: "MAIN_MOVE",
    countsAsMove: true,
    countsForPassing: true,
    triggersOnStop: true,
    resolutionChainId: "chain-1",
    ...overrides
  };
}

describe("CentralMovementEngine", () => {
  const engine = new CentralMovementEngine();

  it("moves a racer and records a movement event without mutating input", () => {
    const state = makeState([makeRacer("a", 2)]);
    const result = engine.move(state, request(), { track: testTrack });
    const moved = engine.getRacer(result.state, "a");

    expect(moved?.position).toBe(5);
    expect(result.movements).toHaveLength(1);
    expect(result.movements[0]).toMatchObject({
      racerInstanceId: "a",
      fromPosition: 2,
      toPosition: 5,
      movementType: "MAIN_MOVE",
      countsAsMove: true,
      countsForPassing: true,
      triggersOnStop: true
    });
    expect(state.currentRace?.racers[0]?.position).toBe(2);
    expect(state.currentRace?.movementHistory).toHaveLength(0);
  });

  it("treats moving zero as no movement", () => {
    const state = makeState([makeRacer("a", 2)]);
    const result = engine.move(state, request({ amount: 0 }), { track: testTrack });
    expect(result.state).toBe(state);
    expect(result.movements).toEqual([]);
  });

  it("moves backward and clamps at Start", () => {
    const state = makeState([makeRacer("a", 2)]);
    const result = engine.move(state, request({ amount: -5 }), { track: testTrack });
    expect(engine.getRacer(result.state, "a")?.position).toBe(0);
    expect(result.movements[0]).toMatchObject({ fromPosition: 2, toPosition: 0 });
    expect(result.passedRacerIds).toEqual([]);
  });

  it("detects passing only when starting behind and ending ahead", () => {
    const state = makeState([makeRacer("a", 2), makeRacer("b", 4, "player-b")]);

    const passed = engine.move(state, request({ amount: 3 }), { track: testTrack });
    expect(passed.passedRacerIds).toEqual(["b"]);

    const endedAlongside = engine.move(state, request({ amount: 2 }), { track: testTrack });
    expect(endedAlongside.passedRacerIds).toEqual([]);
    expect(endedAlongside.sharedWithRacerIds).toEqual(["b"]);

    const stillBehind = engine.move(state, request({ amount: 1 }), { track: testTrack });
    expect(stillBehind.passedRacerIds).toEqual([]);
  });

  it("does not treat temporary overlap during movement as sharing", () => {
    const state = makeState([makeRacer("a", 2), makeRacer("b", 4, "player-b")]);
    const result = engine.move(state, request({ amount: 3 }), { track: testTrack });
    expect(result.passedRacerIds).toEqual(["b"]);
    expect(result.sharedWithRacerIds).toEqual([]);
  });

  it("warps without counting movement or passing but can stop on a space", () => {
    const state = makeState([makeRacer("a", 2), makeRacer("b", 4, "player-b")]);
    const result = engine.warp(
      state,
      {
        racerInstanceId: "a",
        toPosition: 4,
        resolutionChainId: "chain-warp",
        triggersOnStop: true
      },
      { track: testTrack }
    );

    expect(engine.getRacer(result.state, "a")?.position).toBe(4);
    expect(result.movements[0]).toMatchObject({
      movementType: "WARP",
      countsAsMove: false,
      countsForPassing: false,
      triggersOnStop: true
    });
    expect(result.passedRacerIds).toEqual([]);
    expect(result.stoppedRacerIds).toEqual(["a"]);
    expect(result.sharedWithRacerIds).toEqual(["b"]);
  });

  it("warps a racer that stops on a whirl to the paired space", () => {
    const state = makeState([makeRacer("a", 2)]);
    const result = engine.move(state, request({ amount: 2 }), { track: whirlTrack });

    expect(engine.getRacer(result.state, "a")?.position).toBe(6);
    expect(result.movements.map((movement) => movement.movementType)).toEqual([
      "MAIN_MOVE",
      "WARP"
    ]);
    expect(result.movements[1]).toMatchObject({
      fromPosition: 4,
      toPosition: 6,
      movementType: "WARP",
      countsAsMove: false,
      countsForPassing: false
    });
    expect(result.passedRacerIds).toEqual([]);
  });

  it("does not bounce a whirl pair forever when landing on the other end", () => {
    const state = makeState([makeRacer("a", 5)]);
    const result = engine.move(state, request({ amount: 1 }), { track: whirlTrack });

    expect(engine.getRacer(result.state, "a")?.position).toBe(4);
    expect(result.movements.filter((movement) => movement.movementType === "WARP")).toHaveLength(1);
  });

  it("swaps two racers simultaneously without movement or passing triggers", () => {
    const state = makeState([makeRacer("a", 2), makeRacer("b", 4, "player-b")]);
    const result = engine.swap(
      state,
      {
        firstRacerInstanceId: "a",
        secondRacerInstanceId: "b",
        sourceAbilityId: "flip_flop_flop_flip",
        resolutionChainId: "chain-swap"
      },
      { track: testTrack }
    );

    expect(engine.getRacer(result.state, "a")?.position).toBe(4);
    expect(engine.getRacer(result.state, "b")?.position).toBe(2);
    expect(result.movements).toHaveLength(2);
    expect(result.movements.every((movement) => movement.movementType === "SWAP")).toBe(true);
    expect(result.movements.every((movement) => !movement.countsAsMove)).toBe(true);
    expect(result.passedRacerIds).toEqual([]);
    expect(result.stoppedRacerIds).toEqual(["a", "b"]);
  });

  it("skips occupied spaces while moving as the Leaptoad", () => {
    const state = makeState([
      makeRacer("a", 0),
      makeRacer("b", 3, "player-b"),
      makeRacer("c", 4, "player-c")
    ]);

    const result = engine.move(
      state,
      request({ amount: 3, skipOccupiedSpaces: true }),
      { track: testTrack }
    );

    expect(engine.getRacer(result.state, "a")?.position).toBe(5);
    expect(result.skippedRacerIds).toEqual(["b", "c"]);
  });

  it("stops on an occupied space when not skipping", () => {
    const state = makeState([makeRacer("a", 0), makeRacer("b", 3, "player-b")]);
    const result = engine.move(state, request({ amount: 3 }), { track: testTrack });

    expect(engine.getRacer(result.state, "a")?.position).toBe(3);
    expect(result.skippedRacerIds).toEqual([]);
  });

  it("allows tripped racers to complete movement", () => {
    const state = makeState([makeRacer("a", 2, "player-a", { tripped: true })]);
    const result = engine.move(state, request({ amount: 2 }), { track: testTrack });
    expect(engine.getRacer(result.state, "a")?.position).toBe(4);
    expect(engine.getRacer(result.state, "a")?.tripped).toBe(true);
  });

  it("does not move eliminated or finished racers", () => {
    const eliminated = makeState([
      makeRacer("a", 2, "player-a", { eliminated: true })
    ]);
    const finished = makeState([
      makeRacer("a", 2, "player-a", { finished: true, finishPosition: 1 })
    ]);

    expect(engine.move(eliminated, request(), { track: testTrack }).state).toBe(eliminated);
    expect(engine.move(finished, request(), { track: testTrack }).state).toBe(finished);
  });

  it("resolves normal finish-line crossing and awards placement points", () => {
    const state = makeState([makeRacer("a", 8), makeRacer("b", 9, "player-b")]);
    const first = engine.move(state, request({ amount: 2 }), { track: testTrack });
    const firstRacer = engine.getRacer(first.state, "a");

    expect(firstRacer).toMatchObject({
      position: 10,
      finished: true,
      finishPosition: 1
    });
    expect(first.finishedRacerIds).toEqual(["a"]);
    expect(first.passedRacerIds).toEqual(["b"]);
    expect(first.state.currentRace?.placements[0]).toMatchObject({
      racerInstanceId: "a",
      position: 1,
      pointsAwarded: 5
    });

    const second = engine.move(first.state, request({ racerInstanceId: "b", amount: 1 }), {
      track: testTrack
    });
    expect(second.state.currentRace?.placements[1]).toMatchObject({
      racerInstanceId: "b",
      position: 2,
      pointsAwarded: 3
    });
  });

  it("enforces exact-finish movement when requested", () => {
    const state = makeState([makeRacer("a", 8)]);

    const overshoot = engine.move(
      state,
      request({ amount: 3, finishRequirement: "EXACT" }),
      { track: testTrack }
    );
    expect(overshoot.state).toBe(state);
    expect(overshoot.movements).toEqual([]);

    const exact = engine.move(
      state,
      request({ amount: 2, finishRequirement: "EXACT" }),
      { track: testTrack }
    );
    expect(engine.getRacer(exact.state, "a")?.finished).toBe(true);

    const short = engine.move(
      state,
      request({ amount: 1, finishRequirement: "EXACT" }),
      { track: testTrack }
    );
    expect(engine.getRacer(short.state, "a")?.position).toBe(9);
    expect(engine.getRacer(short.state, "a")?.finished).toBe(false);
  });

  it("creates deterministic unique movement IDs", () => {
    const state = makeState([makeRacer("a", 1)]);
    const first = engine.move(state, request({ amount: 1 }), { track: testTrack });
    const second = engine.move(
      first.state,
      request({ amount: 1 }),
      { track: testTrack }
    );

    expect(first.movements[0]?.id).toBe("game-test:movement:0:0");
    expect(second.movements[0]?.id).toBe("game-test:movement:0:1");
  });

  it("rejects invalid track geometry", () => {
    const state = makeState([makeRacer("a", 1)]);
    expect(() =>
      engine.move(
        state,
        request(),
        { track: { ...testTrack, finishPosition: 0, spaces: [] } }
      )
    ).toThrow(/invalid finish geometry/);
  });
});

describe("track special spaces", () => {
  const engine = new CentralMovementEngine();
  const specialSpaces: TrackSpace[] = Array.from(
    { length: 11 },
    (_, index) => ({
      index,
      type: index === 0 ? "START" : index === 10 ? "FINISH" : "NORMAL"
    })
  );
  specialSpaces[2] = { index: 2, type: "STAR", label: "1 point" };
  specialSpaces[4] = { index: 4, type: "ROCK", label: "TRIP!" };
  specialSpaces[6] = { index: 6, type: "ARROW", arrowDelta: 3, label: "3 forward" };
  specialSpaces[8] = { index: 8, type: "ARROW", arrowDelta: -2, label: "2 backward" };

  const specialTrack: TrackDefinition = {
    ...testTrack,
    spaces: specialSpaces
  };

  function specialState(racers: RacerState[]): GameState {
    const base = createInitialGameState({
      id: "game-special",
      settings: {
        mode: "STANDARD",
        maxPlayers: 2,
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
      seed: "special-test"
    });

    return {
      ...base,
      phase: "RACING",
      currentTurnPlayerId: "player-a",
      currentRace: {
        raceNumber: 1,
        trackId: "mild_mile",
        racers,
        turnOrder: ["player-a", "player-b"],
        currentTurnIndex: 0,
        activeRacerInstanceId: null,
        placements: [],
        abilityQueue: [],
        movementHistory: [],
        startingPlayerId: "player-a"
      }
    };
  }

  it("awards a bronze 1-point chip when stopping on a star", () => {
    const state = specialState([makeRacer("a", 0, "player-a")]);
    const result = engine.move(state, request({ amount: 2 }), {
      track: specialTrack
    });

    const racer = engine.getRacer(result.state, "a");
    expect(racer?.position).toBe(2);
    const player = result.state.players.find((p) => p.id === "player-a");
    expect(player?.bronzeChips).toBe(1);
    expect(player?.score).toBe(1);
  });

  it("trips a racer when stopping on a rock", () => {
    const state = specialState([makeRacer("a", 0, "player-a")]);
    const result = engine.move(state, request({ amount: 4 }), {
      track: specialTrack
    });

    const racer = engine.getRacer(result.state, "a");
    expect(racer?.position).toBe(4);
    expect(racer?.tripped).toBe(true);
  });

  it("chains a forward arrow move as a separate track move", () => {
    const state = specialState([makeRacer("a", 0, "player-a")]);
    const result = engine.move(state, request({ amount: 6 }), {
      track: specialTrack
    });

    const racer = engine.getRacer(result.state, "a");
    // Moves 6 to space 6 (arrow +3), then chains +3 to space 9
    expect(racer?.position).toBe(9);
    expect(result.movements).toHaveLength(2);
    expect(result.movements[0]?.movementType).toBe("MAIN_MOVE");
    expect(result.movements[1]?.movementType).toBe("TRACK_MOVE");
    expect(result.movements[1]?.fromPosition).toBe(6);
    expect(result.movements[1]?.toPosition).toBe(9);
    expect(result.movements[1]?.countsAsMove).toBe(false);
  });

  it("chains a backward arrow move as a separate track move", () => {
    const moved = engine.move(specialState([makeRacer("a", 6, "player-a")]), request({ amount: 2 }), {
      track: specialTrack
    });
    // Moves 2 to space 8 (arrow -2 → space 6), which is itself arrow +3 → space 9
    const racer = engine.getRacer(moved.state, "a");
    expect(racer?.position).toBe(9);
    expect(moved.movements).toHaveLength(3);
    expect(moved.movements[1]?.movementType).toBe("TRACK_MOVE");
    expect(moved.movements[1]?.fromPosition).toBe(8);
    expect(moved.movements[1]?.toPosition).toBe(6);
    expect(moved.movements[2]?.movementType).toBe("TRACK_MOVE");
    expect(moved.movements[2]?.fromPosition).toBe(6);
    expect(moved.movements[2]?.toPosition).toBe(9);
  });

  it("triggers star effect on warp", () => {
    const state = specialState([makeRacer("a", 0, "player-a")]);
    const result = engine.warp(
      state,
      { racerInstanceId: "a", toPosition: 2, triggersOnStop: true, resolutionChainId: "chain" },
      { track: specialTrack }
    );

    const racer = engine.getRacer(result.state, "a");
    expect(racer?.position).toBe(2);
    const player = result.state.players.find((p) => p.id === "player-a");
    expect(player?.bronzeChips).toBe(1);
  });

  it("triggers rock effect on warp", () => {
    const state = specialState([makeRacer("a", 0, "player-a")]);
    const result = engine.warp(
      state,
      { racerInstanceId: "a", toPosition: 4, triggersOnStop: true, resolutionChainId: "chain" },
      { track: specialTrack }
    );

    const racer = engine.getRacer(result.state, "a");
    expect(racer?.position).toBe(4);
    expect(racer?.tripped).toBe(true);
  });

  it("triggers arrow effect on swap", () => {
    const state = specialState([
      makeRacer("a", 0, "player-a"),
      makeRacer("b", 6, "player-b")
    ]);
    const result = engine.swap(
      state,
      {
        firstRacerInstanceId: "a",
        secondRacerInstanceId: "b",
        sourceAbilityId: "test_swap",
        resolutionChainId: "chain"
      },
      { track: specialTrack }
    );

    const racerA = engine.getRacer(result.state, "a");
    const racerB = engine.getRacer(result.state, "b");
    // A swaps to 6 (arrow +3), chains to 9
    expect(racerA?.position).toBe(9);
    // B swaps to 0 (START)
    expect(racerB?.position).toBe(0);
    expect(result.movements).toHaveLength(3); // swap x2 + arrow chain
  });

  it("does not trigger space effects when triggersOnStop is false", () => {
    const state = specialState([makeRacer("a", 0, "player-a")]);
    const result = engine.move(state, request({ amount: 2, triggersOnStop: false }), {
      track: specialTrack
    });

    const player = result.state.players.find((p) => p.id === "player-a");
    expect(player?.bronzeChips).toBe(0);
  });
});
