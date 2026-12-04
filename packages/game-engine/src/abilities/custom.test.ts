import { describe, expect, it } from "vitest";
import type { TrackDefinition, TrackSpace } from "@magical-athlete/game-data";
import {
  CUSTOM_ABILITY_DEFINITIONS,
  CUSTOM_RACERS,
  customAbilityId
} from "@magical-athlete/game-data";
import type { GameState, RacerState } from "@magical-athlete/shared";
import { createInitialGameState } from "../state/create-game";
import { SeededRandomSource, type RandomSource } from "../rng/random";
import { moveRacer } from "../movement/central-movement-engine";
import { moveActiveRacer } from "../race/turn-manager";
import { AbilityEngine } from "./engine";
import type { AbilityProcessOptions } from "./engine";
import { createDefaultAbilityRegistry } from "./register-handlers";
import type { AbilityEvent } from "./types";

const spaces: TrackSpace[] = Array.from({ length: 33 }, (_, index) => ({
  index,
  type:
    index === 0
      ? "START"
      : index === 32
        ? "FINISH"
        : index === 10
          ? "STAR"
          : "NORMAL"
}));

const testTrack: TrackDefinition = {
  id: "mild_mile",
  name: "Mild Mile",
  spaces,
  corners: [5, 15, 25],
  finishPosition: 32,
  layout: {
    coordinateSystem: "SVG_VIEWBOX",
    viewBox: "0 0 100 100",
    spaceCoordinates: []
  },
  verificationStatus: "VERIFIED",
  enabled: true,
  sourceNotes: ["Synthetic test track; not original board geometry."]
};

function makeRacer(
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

function makeState(
  racers: RacerState[],
  extra: Partial<GameState> = {}
): GameState {
  const base = createInitialGameState({
    id: "game-custom-test",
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
    seed: "custom-test"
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
      boardCounters: [],
      startingPlayerId: "player-a"
    },
    ...extra
  };
}

function event(
  type: string,
  data: Record<string, unknown>,
  actorRacerId?: string
): AbilityEvent {
  return {
    id: `event-${type}`,
    type,
    data,
    ...(actorRacerId === undefined ? {} : { actorRacerId }),
    resolutionChainId: "chain-1"
  };
}

function options(
  extra: Partial<AbilityProcessOptions> = {},
  random: RandomSource = new SeededRandomSource("custom-test")
): AbilityProcessOptions {
  return { track: testTrack, random, ...extra };
}

function scriptedRandom(faces: number[]) {
  let index = 0;
  return {
    nextUint32: () => faces[Math.min(index++, faces.length - 1)]! - 1,
    serialize: () => "1.2.3.4"
  };
}

const engine = new AbilityEngine(createDefaultAbilityRegistry());

function positionOf(state: GameState, instanceId: string): number | undefined {
  return state.currentRace?.racers.find((racer) => racer.instanceId === instanceId)
    ?.position;
}

function racerOf(state: GameState, instanceId: string): RacerState | undefined {
  return state.currentRace?.racers.find(
    (racer) => racer.instanceId === instanceId
  );
}

function moveAndResolve(
  state: GameState,
  racerInstanceId: string,
  amount: number,
  extra: Partial<AbilityProcessOptions> = {},
  random: RandomSource = new SeededRandomSource("custom-test")
): GameState {
  const minimumPosition = engine.getMinimumPosition(state, racerInstanceId);
  const finishRequirement = engine.getFinishRequirement(
    state,
    racerInstanceId
  );
  const result = moveRacer(
    state,
    {
      racerInstanceId,
      amount,
      movementType: "MAIN_MOVE",
      countsAsMove: true,
      countsForPassing: true,
      triggersOnStop: true,
      resolutionChainId: "chain-1",
      ...(finishRequirement === "NORMAL" ? {} : { finishRequirement }),
      ...(minimumPosition === undefined ? {} : { minimumPosition }),
      ...(engine.shouldStopBeforeFinish(state, racerInstanceId)
        ? { stopBeforeFinish: true }
        : {})
    },
    testTrack
  );
  const resolution = engine.processMovementResult(
    result.state,
    result,
    event(
      "MAIN_MOVE_RESOLVED",
      { racerId: racerInstanceId, amount },
      racerInstanceId
    ),
    options(extra, random)
  );
  return resolution.state;
}

describe("custom ability registry", () => {
  it("registers a handler for every custom ability", () => {
    const registry = createDefaultAbilityRegistry();
    const missing = CUSTOM_ABILITY_DEFINITIONS.filter(
      (definition) => registry.getHandler(definition.handler) === undefined
    );
    expect(missing).toEqual([]);
    expect(CUSTOM_ABILITY_DEFINITIONS).toHaveLength(119);
    expect(
      new Set(CUSTOM_ABILITY_DEFINITIONS.map((definition) => definition.id)).size
    ).toBe(119);
    expect(
      new Set(CUSTOM_ABILITY_DEFINITIONS.map((definition) => definition.racerId))
    ).toEqual(
      new Set(
        Object.values(CUSTOM_RACERS)
          .filter((racer) => racer.implementationStatus === "IMPLEMENTED")
          .map((racer) => racer.id)
      )
    );
  });
});

describe("custom passive and movement abilities", () => {
  it("adds Achilles' +2 roll bonus and moves him back on a marked space", () => {
    const state = makeState([makeRacer("achilles", "achilles", 11)]);
    expect(
      engine.getMainMoveModifier(state, "achilles", options())
    ).toBe(2);

    const moved = moveAndResolve(state, "achilles", 4);
    expect(positionOf(moved, "achilles")).toBe(9);
  });

  it("starts Bigfoot's opponents on 15 and adds 6 to Bigfoot's rolls", () => {
    const state = makeState([
      makeRacer("big", "bigfoot", 0),
      makeRacer("other", "nobody", 0, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options()
    );
    expect(positionOf(result.state, "other")).toBe(15);
    expect(positionOf(result.state, "big")).toBe(0);
    expect(
      engine.getMainMoveModifier(
        result.state,
        "big",
        options()
      )
    ).toBe(6);
  });

  it("warpes the Acrobat to the closest occupied point ahead", () => {
    const state = makeState([
      makeRacer("acro", "acrobat", 4),
      makeRacer("other", "nobody", 8, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event("RACER_TURN_STARTED", { racerId: "acro" }, "acro"),
      options({ decide: () => true })
    );
    expect(positionOf(result.state, "acro")).toBe(8);
  });

  it("lets the Amazon advance 5 instead of rolling", () => {
    const state = makeState([makeRacer("amazon", "amazon", 3)]);
    const result = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "amazon" }, "amazon"),
      options({ decide: () => true })
    );
    expect(result.state.currentRace?.mainMoveOverride).toBe(5);
    expect(result.state.currentRace?.skipRoll).toBe(true);
  });

  it("counts Android's advances up 1, 2, 3", () => {
    let state = makeState([makeRacer("android", "android", 0)]);
    const expected = [1, 2, 3];
    for (const amount of expected) {
      state = engine.processEvent(
        state,
        event("BEFORE_MAIN_MOVE", { racerId: "android" }, "android"),
        options()
      ).state;
      expect(state.currentRace?.mainMoveOverride).toBe(amount);
      state = {
        ...state,
        currentRace: {
          ...state.currentRace!,
          mainMoveOverride: null,
          skipRoll: false
        }
      };
    }
  });

  it("lets Allosaurus and Beipiaosaurus follow matching movements", () => {
    const state = makeState([
      makeRacer("allo", "allosaurus", 2),
      makeRacer("beip", "beipiaosaurus", 2, "player-b")
    ]);
    const four = engine.processEvent(
      state,
      event(
        "RACER_MOVED",
        { racerId: "other", fromPosition: 1, toPosition: 5 },
        "other"
      ),
      options()
    );
    expect(positionOf(four.state, "allo")).toBe(6);

    const two = engine.processEvent(
      state,
      event(
        "RACER_MOVED",
        { racerId: "other", fromPosition: 1, toPosition: 3 },
        "other"
      ),
      options()
    );
    expect(positionOf(two.state, "beip")).toBe(4);
  });

  it("starts Atlas at 22, advances 1, and never falls behind 22", () => {
    const state = makeState([makeRacer("atlas", "atlas", 0)]);
    const started = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    expect(positionOf(started, "atlas")).toBe(22);

    const advanced = engine.processEvent(
      started,
      event("BEFORE_MAIN_MOVE", { racerId: "atlas" }, "atlas"),
      options()
    ).state;
    expect(advanced.currentRace?.mainMoveOverride).toBe(1);

    const pushed = moveAndResolve(advanced, "atlas", -5);
    expect(positionOf(pushed, "atlas")).toBe(22);
  });

  it("keeps the Astronaut at the finish line on the first two turns", () => {
    let state = makeState([makeRacer("astro", "astronaut", 25)]);
    state = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "astro" }, "astro"),
      options({}, scriptedRandom([20, 20, 20]))
    ).state;
    expect(state.currentRace?.mainMoveOverride).toBe(60);
    const first = moveAndResolve(
      state,
      "astro",
      60,
      { random: scriptedRandom([20, 20, 20]) }
    );
    expect(positionOf(first, "astro")).toBe(31);
    expect(racerOf(first, "astro")?.finished).toBe(false);
  });

  it("uses Brownie's space-8 finish rule", () => {
    const state = makeState([makeRacer("brownie", "brownie", 7)]);
    const result = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "brownie" }, "brownie"),
      options()
    );
    expect(result.state.currentRace?.mainMoveOverride).toBe(25);
  });
});

describe("custom counters and marked spaces", () => {
  it("places Air Elemental counters and sends racers back to start or 15", () => {
    const state = makeState([
      makeRacer("air", "air_elemental", 0),
      makeRacer("other", "nobody", 1, "player-b")
    ]);
    const placed = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    expect(
      placed.currentRace?.boardCounters?.map((counter) => counter.position)
    ).toEqual([6, 22]);

    const first = engine.processEvent(
      placed,
      event(
        "RACER_STOPPED",
        { racerId: "other", position: 6, sharedWithRacerIds: [] },
        "other"
      ),
      options()
    ).state;
    expect(positionOf(first, "other")).toBe(0);

    const second = engine.processEvent(
      placed,
      event(
        "RACER_STOPPED",
        { racerId: "other", position: 22, sharedWithRacerIds: [] },
        "other"
      ),
      options()
    ).state;
    expect(positionOf(second, "other")).toBe(15);
  });

  it("places Angel auras and advances the racer landing on one", () => {
    const state = makeState([
      makeRacer("angel", "angel", 0),
      makeRacer("other", "nobody", 9, "player-b")
    ]);
    const placed = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    expect(placed.currentRace?.boardCounters).toHaveLength(5);

    const aired = engine.processEvent(
      placed,
      event(
        "RACER_STOPPED",
        { racerId: "other", position: 9, sharedWithRacerIds: [] },
        "other"
      ),
      options()
    ).state;
    expect(positionOf(aired, "other")).toBe(10);
    expect(aired.currentRace?.boardCounters).toHaveLength(4);
  });

  it("places Bear food and collects it for the Bear's owner", () => {
    const state = makeState([
      makeRacer("bear", "bear", 0),
      makeRacer("other", "nobody", 1, "player-b")
    ]);
    const placed = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    const food = placed.currentRace?.boardCounters?.[0];
    expect(food?.kind).toBe("bear_food");
    expect(placed.currentRace?.boardCounters).toHaveLength(12);

    const collected = engine.processEvent(
      placed,
      event(
        "RACER_STOPPED",
        {
          racerId: "bear",
          position: food!.position,
          sharedWithRacerIds: []
        },
        "bear"
      ),
      options()
    ).state;
    expect(
      collected.players.find((player) => player.id === "player-a")?.counters
        ?.food
    ).toBe(1);
    expect(collected.currentRace?.boardCounters).toHaveLength(11);
  });

  it("places a fifth Blob counter and finishes Blob", () => {
    const existing = [1, 2, 3, 4].map((position, index) => ({
      id: `blob-${index}`,
      kind: "blob",
      position,
      ownerRacerId: "blob",
      ownerId: "player-a"
    }));
    const state = makeState([
      makeRacer("blob", "blob", 10),
      makeRacer("other", "nobody", 10, "player-b")
    ]);
    state.currentRace!.boardCounters = existing;

    const result = engine.processEvent(
      state,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["blob", "other"], position: 10 },
        "other"
      ),
      options()
    );
    expect(result.state.currentRace?.boardCounters).toHaveLength(5);
    expect(racerOf(result.state, "blob")?.finished).toBe(true);
  });

  it("moves every other racer in front of the Alien", () => {
    const state = makeState([
      makeRacer("alien", "alien", 10),
      makeRacer("one", "nobody", 2, "player-b"),
      makeRacer("two", "nobody", 12, "player-c")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "MARKED_SPACE",
        { racerId: "alien", position: 10, sharedWithRacerIds: [] },
        "alien"
      ),
      options()
    );
    expect(positionOf(result.state, "one")).toBe(11);
    expect(positionOf(result.state, "two")).toBe(11);
  });

  it("trips or moves marked-space racers according to the card", () => {
    const baron = makeState([makeRacer("baron", "baron", 5)]);
    const baronResult = engine.processEvent(
      baron,
      event(
        "MARKED_SPACE",
        { racerId: "baron", position: 5, sharedWithRacerIds: [] },
        "baron"
      ),
      options()
    );
    expect(positionOf(baronResult.state, "baron")).toBe(6);
    expect(
      baronResult.state.players.find((player) => player.id === "player-a")
        ?.score
    ).toBe(1);

    const baronet = makeState([makeRacer("baronet", "baronet", 5)]);
    baronet.players[0]!.score = 3;
    const baronetResult = engine.processEvent(
      baronet,
      event(
        "MARKED_SPACE",
        { racerId: "baronet", position: 5, sharedWithRacerIds: [] },
        "baronet"
      ),
      options()
    );
    expect(positionOf(baronetResult.state, "baronet")).toBe(4);
    expect(
      baronetResult.state.players.find((player) => player.id === "player-a")
        ?.score
    ).toBe(2);
  });

  it("moves all other racers back 3 for Bunyip", () => {
    const state = makeState([
      makeRacer("bunyip", "bunyip", 5),
      makeRacer("other", "nobody", 10, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "MARKED_SPACE",
        { racerId: "bunyip", position: 5, sharedWithRacerIds: [] },
        "bunyip"
      ),
      options({ decide: () => true })
    );
    expect(positionOf(result.state, "other")).toBe(7);
  });
});

describe("custom share-space abilities", () => {
  it("destroys a sharing racer with Butcher and gains food", () => {
    const state = makeState([
      makeRacer("butcher", "butcher", 10),
      makeRacer("victim", "nobody", 10, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["butcher", "victim"], position: 10 },
        "victim"
      ),
      options()
    );
    expect(racerOf(result.state, "victim")?.eliminated).toBe(true);
    expect(positionOf(result.state, "butcher")).toBe(11);
    expect(
      result.state.players.find((player) => player.id === "player-a")?.counters
        ?.food
    ).toBe(1);
  });

  it("does not destroy Armadillo, but Armadillo still advances 2", () => {
    const state = makeState([
      makeRacer("butcher", "butcher", 10),
      makeRacer("armadillo", "armadillo", 10, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["butcher", "armadillo"], position: 10 },
        "armadillo"
      ),
      options()
    );
    expect(racerOf(result.state, "armadillo")?.eliminated).toBe(false);
    expect(positionOf(result.state, "armadillo")).toBe(12);
  });

  it("lets Basilisk destroy all sharers and advance 5 per racer", () => {
    const state = makeState([
      makeRacer("basilisk", "basilisk", 10),
      makeRacer("one", "nobody", 10, "player-b"),
      makeRacer("two", "nobody", 10, "player-c")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["basilisk", "one", "two"], position: 10 },
        "one"
      ),
      options({ decide: () => true })
    );
    expect(racerOf(result.state, "one")?.eliminated).toBe(true);
    expect(racerOf(result.state, "two")?.eliminated).toBe(true);
    expect(positionOf(result.state, "basilisk")).toBe(20);
  });

  it("lets Alligator destroy a racer then roll 1d4", () => {
    const state = makeState([
      makeRacer("gator", "alligator", 10),
      makeRacer("victim", "nobody", 10, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["gator", "victim"], position: 10 },
        "victim"
      ),
      options({ decide: () => true }, scriptedRandom([4]))
    );
    expect(racerOf(result.state, "victim")?.eliminated).toBe(true);
    expect(positionOf(result.state, "gator")).toBe(14);
  });

  it("moves Bride to 15 with a male racer and 2 otherwise", () => {
    const male = makeState([
      makeRacer("bride", "bride", 10),
      makeRacer("man", "achilles", 10, "player-b")
    ]);
    const maleResult = engine.processEvent(
      male,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["bride", "man"], position: 10 },
        "man"
      ),
      options()
    );
    expect(positionOf(maleResult.state, "bride")).toBe(15);

    const female = makeState([
      makeRacer("bride", "bride", 10),
      makeRacer("woman", "cheerleader", 10, "player-b")
    ]);
    const femaleResult = engine.processEvent(
      female,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["bride", "woman"], position: 10 },
        "woman"
      ),
      options()
    );
    expect(positionOf(femaleResult.state, "bride")).toBe(12);
  });
});

describe("custom decision abilities", () => {
  it("lets Assassin destroy one racer before the first race", () => {
    const state = makeState([
      makeRacer("assassin", "assassin", 0),
      makeRacer("victim", "nobody", 0, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options({
        decide: () => ({
          activate: true,
          parameters: { targetRacerId: "victim" }
        })
      })
    );
    expect(racerOf(result.state, "victim")?.eliminated).toBe(true);
  });

  it("asks Banshee's owner which racer to move behind her", () => {
    const state = makeState([
      makeRacer("banshee", "banshee", 10),
      makeRacer("other", "nobody", 20, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event("RACER_TURN_STARTED", { racerId: "banshee" }, "banshee"),
      options({
        decide: () => ({
          activate: true,
          parameters: { targetRacerId: "other" }
        })
      })
    );
    expect(positionOf(result.state, "other")).toBe(9);
  });

  it("lets Archer destroy a racer exactly three spaces ahead", () => {
    const state = makeState([
      makeRacer("archer", "archer", 5),
      makeRacer("victim", "nobody", 8, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event("RACER_TURN_STARTED", { racerId: "archer" }, "archer"),
      options({
        decide: () => ({
          activate: true,
          parameters: { targetRacerId: "victim" }
        })
      })
    );
    expect(racerOf(result.state, "victim")?.eliminated).toBe(true);
    expect(positionOf(result.state, "archer")).toBe(6);
  });

  it("lets Amphisbaena destroy a racer directly beside it", () => {
    const state = makeState([
      makeRacer("amph", "amphisbaena", 5),
      makeRacer("victim", "nobody", 6, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event("RACER_TURN_STARTED", { racerId: "amph" }, "amph"),
      options({
        decide: () => ({
          activate: true,
          parameters: { targetRacerId: "victim" }
        })
      })
    );
    expect(racerOf(result.state, "victim")?.eliminated).toBe(true);
  });

  it("lets the Bounty Hunter choose a target and claim the bounty", () => {
    const state = makeState([
      makeRacer("hunter", "bounty_hunter", 0),
      makeRacer("target", "nobody", 10, "player-b")
    ]);
    const chosen = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options({
        decide: () => ({
          activate: true,
          parameters: { targetPlayerId: "player-b" }
        })
      })
    ).state;
    expect(
      racerOf(chosen, "hunter")?.temporaryData.bountyTargetPlayerId
    ).toBe("player-b");

    const claimed = engine.processEvent(
      chosen,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["hunter", "target"], position: 10 },
        "target"
      ),
      options()
    ).state;
    expect(racerOf(claimed, "hunter")?.finished).toBe(true);
    expect(positionOf(claimed, "target")).toBe(0);
  });

  it("lets Baker spend food on a share and give food on a marked space", () => {
    const state = makeState([makeRacer("baker", "baker", 5)]);
    const withFood = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    expect(
      withFood.players.find((player) => player.id === "player-a")?.counters?.food
    ).toBe(10);

    const shared = engine.processEvent(
      withFood,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["baker", "other"], position: 5 },
        "other"
      ),
      options()
    ).state;
    expect(positionOf(shared, "baker")).toBe(6);
    expect(
      shared.players.find((player) => player.id === "player-a")?.counters?.food
    ).toBe(9);

    const gave = engine.processEvent(
      shared,
      event(
        "MARKED_SPACE",
        { racerId: "baker", position: 5, sharedWithRacerIds: [] },
        "baker"
      ),
      options({
        decide: () => ({
          activate: true,
          parameters: { targetPlayerId: "player-b" }
        })
      })
    ).state;
    expect(
      gave.players.find((player) => player.id === "player-a")?.counters?.food
    ).toBe(8);
    expect(
      gave.players.find((player) => player.id === "player-b")?.counters?.food
    ).toBe(1);
  });

  it("has Bouncer's target choose the push-back method", () => {
    const state = makeState([
      makeRacer("bouncer", "bouncer", 10),
      makeRacer("other", "nobody", 10, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["bouncer", "other"], position: 10 },
        "other"
      ),
      options({
        decide: () => ({
          activate: true,
          parameters: { mode: "MOVE_BACK_3" }
        })
      })
    );
    expect(positionOf(result.state, "other")).toBe(7);
  });

  it("starts Burning Man on 8 and eliminates him when passed", () => {
    const state = makeState([
      makeRacer("burn", "burning_man", 0),
      makeRacer("runner", "nobody", 4, "player-b")
    ]);
    const started = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    expect(positionOf(started, "burn")).toBe(8);

    const passed = engine.processEvent(
      started,
      event(
        "RACER_PASSED",
        { racerId: "runner", passedRacerId: "burn" },
        "runner"
      ),
      options()
    ).state;
    expect(racerOf(passed, "burn")?.eliminated).toBe(true);
  });

  it("lets Argus block movement and lose a crowded turn", () => {
    const state = makeState([
      makeRacer("argus", "argus", 5),
      makeRacer("mover", "nobody", 2, "player-b")
    ]);
    expect(engine.getMovementBarrier(state, "mover")).toBe(5);

    const crowded = makeState([
      makeRacer("argus", "argus", 5),
      makeRacer("one", "nobody", 5, "player-b"),
      makeRacer("two", "nobody", 5, "player-c")
    ]);
    const result = engine.processEvent(
      crowded,
      event("RACER_TURN_STARTED", { racerId: "argus" }, "argus"),
      options()
    );
    expect(result.state.currentRace?.turnStage).toBe("TURN_COMPLETE");
  });

  it("clamps roll movement at Argus but lets a non-roll ability pass", () => {
    const base = makeState([
      makeRacer("argus", "argus", 5, "player-b"),
      makeRacer("mover", "nobody", 2)
    ]);
    const state: GameState = {
      ...base,
      currentRace: {
        ...base.currentRace!,
        activeRacerInstanceId: "mover",
        turnStage: "AWAITING_MOVE",
        lastRoll: 5,
        turnStartPosition: 2
      }
    };

    const rolled = moveActiveRacer(state, testTrack, undefined, {
      engine,
      track: testTrack,
      random: new SeededRandomSource("custom-test"),
      decide: () => false
    });
    expect(positionOf(rolled.state, "mover")).toBe(5);

    const fixed: GameState = {
      ...state,
      currentRace: { ...state.currentRace!, skipRoll: true }
    };
    const passed = moveActiveRacer(fixed, testTrack, undefined, {
      engine,
      track: testTrack,
      random: new SeededRandomSource("custom-test"),
      decide: () => false
    });
    expect(positionOf(passed.state, "mover")).toBe(7);
  });

  it("awards Aristocrat 5 points at race start and penalizes a share", () => {
    const state = makeState([makeRacer("aristo", "aristocrat", 5)]);
    const started = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    expect(
      started.players.find((player) => player.id === "player-a")?.score
    ).toBe(5);

    const shared = engine.processEvent(
      started,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["aristo", "other"], position: 5 },
        "other"
      ),
      options()
    ).state;
    expect(positionOf(shared, "aristo")).toBe(4);
    expect(
      shared.players.find((player) => player.id === "player-a")?.score
    ).toBe(4);
  });
});describe("second-batch passive and roll abilities", () => {
  it("lets Canary copy the current leader's ability", () => {
    const state = makeState([
      makeRacer("canary", "canary", 2),
      makeRacer("big", "bigfoot", 6, "player-b")
    ]);
    expect(engine.getMainMoveModifier(state, "canary", options())).toBe(6);
  });

  it("gives Caterpillar its instead-of-turn power from space 15", () => {
    const before = makeState([makeRacer("cat", "caterpillar", 14)]);
    const early = engine.processEvent(
      before,
      event("BEFORE_MAIN_MOVE", { racerId: "cat" }, "cat"),
      options({ decide: () => true })
    ).state;
    expect(early.currentRace?.mainMoveOverride).toBeUndefined();

    const ready = makeState([makeRacer("cat", "caterpillar", 15)]);
    const result = engine.processEvent(
      ready,
      event("BEFORE_MAIN_MOVE", { racerId: "cat" }, "cat"),
      options({ decide: () => true }, scriptedRandom([2]))
    ).state;
    expect(result.currentRace?.mainMoveOverride).toBe(5);
  });

  it("moves Cecaelia on any 3 or 5 rolled", () => {
    const state = makeState([makeRacer("cec", "cecaelia", 10)]);
    const three = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "other", roll: 3 }, "other"),
      options()
    ).state;
    expect(positionOf(three, "cec")).toBe(14);

    const five = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "other", roll: 5 }, "other"),
      options()
    ).state;
    expect(positionOf(five, "cec")).toBe(6);
  });

  it("makes Centipede lose the race on a 1 and advance half otherwise", () => {
    const state = makeState([makeRacer("pede", "centipede", 5)]);
    const lost = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "pede" }, "pede"),
      options({}, scriptedRandom([1]))
    ).state;
    expect(racerOf(lost, "pede")?.eliminated).toBe(true);

    const advanced = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "pede" }, "pede"),
      options({}, scriptedRandom([10]))
    ).state;
    expect(advanced.currentRace?.mainMoveOverride).toBe(5);
  });

  it("gives Chameleon a drawn racer's abilities", () => {
    const state = makeState([
      makeRacer("cham", "chameleon", 0),
      makeRacer("amazon", "amazon", 0, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    expect(racerOf(result, "cham")?.activeAbilities).toEqual([
      customAbilityId("amazon")
    ]);
  });

  it("has Chaos rotate racer ownership to the right", () => {
    const state = makeState([
      makeRacer("one", "chaos", 5, "player-a"),
      makeRacer("two", "nobody", 6, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event("MARKED_SPACE", { racerId: "one", position: 5 }, "one"),
      options({ decide: () => true })
    ).state;
    expect(racerOf(result, "one")?.ownerId).toBe("player-b");
    expect(racerOf(result, "two")?.ownerId).toBe("player-c");
  });

  it("lets the Chief reroll a 2", () => {
    const state = makeState([makeRacer("chief", "chief", 5)]);
    const result = engine.processEvent(
      state,
      event(
        "MAIN_MOVE_ROLLED",
        { rollerRacerId: "chief", roll: 2 },
        "chief"
      ),
      options({ decide: () => true }, scriptedRandom([5]))
    ).state;
    expect(result.currentRace?.mainMoveOverride).toBe(5);
  });

  it("lets the Conjurer reroll only the first main roll", () => {
    const state = makeState([makeRacer("conj", "conjurer", 5)]);
    const first = engine.processEvent(
      state,
      event(
        "MAIN_MOVE_ROLLED",
        { rollerRacerId: "conj", roll: 2 },
        "conj"
      ),
      options({ decide: () => true }, scriptedRandom([6]))
    ).state;
    expect(first.currentRace?.mainMoveOverride).toBe(6);

    const second = engine.processEvent(
      first,
      event(
        "MAIN_MOVE_ROLLED",
        { rollerRacerId: "conj", roll: 3 },
        "conj"
      ),
      options({ decide: () => true }, scriptedRandom([4]))
    ).state;
    expect(second.currentRace?.mainMoveOverride).toBe(6);

    const reset = engine.processEvent(
      second,
      event("RACER_TURN_STARTED", { racerId: "conj" }, "conj"),
      options()
    ).state;
    const third = engine.processEvent(
      reset,
      event(
        "MAIN_MOVE_ROLLED",
        { rollerRacerId: "conj", roll: 3 },
        "conj"
      ),
      options({ decide: () => true }, scriptedRandom([4]))
    ).state;
    expect(third.currentRace?.mainMoveOverride).toBe(4);
  });

  it("lets the Cowgirl advance when any player rolls a 2", () => {
    const state = makeState([makeRacer("cow", "cowgirl", 5)]);
    const result = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "other", roll: 2 }, "other"),
      options({ decide: () => true })
    ).state;
    expect(positionOf(result, "cow")).toBe(6);
  });

  it("moves Cyclops only on ones and advances it on anyone's 1", () => {
    const state = makeState([makeRacer("cyc", "cyclops", 5)]);
    const blank = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "cyc", roll: 3 }, "cyc"),
      options()
    ).state;
    expect(blank.currentRace?.mainMoveOverride).toBe(0);

    const one = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "cyc", roll: 1 }, "cyc"),
      options()
    ).state;
    expect(one.currentRace?.mainMoveOverride).toBe(7);

    const otherOne = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "other", roll: 1 }, "other"),
      options()
    ).state;
    expect(positionOf(otherOne, "cyc")).toBe(12);
  });
});

describe("second-batch before-race and start-of-turn abilities", () => {
  it("gives the Chef, Chihuahua, and Coyote their counters", () => {
    const chef = makeState([makeRacer("chef", "chef", 0)]);
    const fed = engine.processEvent(
      chef,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    expect(
      fed.players.find((player) => player.id === "player-a")?.counters?.food
    ).toBe(10);

    const dog = makeState([makeRacer("dog", "chihuahua", 0)]);
    const ankles = engine.processEvent(
      dog,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    expect(
      ankles.players.find((player) => player.id === "player-a")?.counters?.ankle
    ).toBe(1);

    const coyote = makeState([makeRacer("yote", "coyote", 5)]);
    const share = engine.processEvent(
      coyote,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["yote", "other"], position: 5 },
        "other"
      ),
      options()
    ).state;
    expect(
      share.players.find((player) => player.id === "player-a")?.counters?.food
    ).toBe(1);
  });

  it("starts Cocoon on 15 and Conch on its rolled space", () => {
    const cocoon = makeState([makeRacer("cocoon", "cocoon", 0)]);
    const started = engine.processEvent(
      cocoon,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    expect(positionOf(started, "cocoon")).toBe(15);

    const conch = makeState([makeRacer("conch", "conch", 0)]);
    const rolled = engine.processEvent(
      conch,
      event("BEFORE_RACE", {}),
      options({}, scriptedRandom([5]))
    ).state;
    expect(positionOf(rolled, "conch")).toBe(5);
  });

  it("places both Clone tokens and rolls them each turn", () => {
    const state = makeState([makeRacer("clone", "clone", 0)]);
    const placed = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    expect(
      placed.currentRace?.boardCounters?.filter(
        (counter) => counter.kind === "clone"
      )
    ).toHaveLength(2);

    const rolled = engine.processEvent(
      placed,
      event("RACER_TURN_STARTED", { racerId: "clone" }, "clone"),
      options({}, scriptedRandom([6, 6]))
    ).state;
    expect(
      rolled.currentRace?.boardCounters
        ?.filter((counter) => counter.kind === "clone")
        .map((counter) => counter.position)
    ).toEqual([6, 6]);
  });

  it("moves Chupacabra for its capture counters", () => {
    const state = makeState([makeRacer("chupa", "chupacabra", 10)]);
    const shared = engine.processEvent(
      state,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["chupa", "other"], position: 10 },
        "other"
      ),
      options()
    ).state;
    expect(positionOf(shared, "chupa")).toBe(9);
    expect(racerOf(shared, "chupa")?.temporaryData.captureCounters).toBe(1);

    const advanced = engine.processEvent(
      shared,
      event("RACER_TURN_STARTED", { racerId: "chupa" }, "chupa"),
      options({ decide: () => true })
    ).state;
    expect(positionOf(advanced, "chupa")).toBe(10);
  });

  it("lets Cyborg alternate a d6-1 turn with a fixed 4", () => {
    const state = makeState([makeRacer("cyborg", "cyborg", 5)]);
    const first = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "cyborg" }, "cyborg"),
      options({}, scriptedRandom([4]))
    ).state;
    expect(first.currentRace?.mainMoveOverride).toBe(3);

    const second = engine.processEvent(
      first,
      event("BEFORE_MAIN_MOVE", { racerId: "cyborg" }, "cyborg"),
      options()
    ).state;
    expect(second.currentRace?.mainMoveOverride).toBe(4);
  });

  it("accumulates Dalmatian's rolls and finishes at 101", () => {
    const state = makeState([makeRacer("dal", "dalmatian", 0)]);
    const rolled = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "dal" }, "dal"),
      options({}, scriptedRandom([20, 20]))
    ).state;
    expect(racerOf(rolled, "dal")?.temporaryData.dalmatianTotal).toBe(40);
    expect(rolled.currentRace?.mainMoveOverride).toBe(0);

    const near = makeState([
      makeRacer("dal", "dalmatian", 0, "player-a", {
        temporaryData: { dalmatianTotal: 80 }
      })
    ]);
    const finished = engine.processEvent(
      near,
      event("BEFORE_MAIN_MOVE", { racerId: "dal" }, "dal"),
      options({}, scriptedRandom([20, 20]))
    ).state;
    expect(racerOf(finished, "dal")?.finished).toBe(true);
  });
});describe("second-batch share-space and battle abilities", () => {
  it("feeds a Chef sharer and spends food on marked spaces", () => {
    const state = makeState([
      makeRacer("chef", "chef", 5),
      makeRacer("other", "nobody", 5, "player-b")
    ]);
    const fed = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    const shared = engine.processEvent(
      fed,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["chef", "other"], position: 5 },
        "other"
      ),
      options()
    ).state;
    expect(positionOf(shared, "chef")).toBe(6);
    expect(
      shared.players.find((player) => player.id === "player-a")?.counters?.food
    ).toBe(9);
    expect(
      shared.players.find((player) => player.id === "player-b")?.counters?.food
    ).toBe(1);

    const marked = engine.processEvent(
      shared,
      event("MARKED_SPACE", { racerId: "chef", position: 5 }, "chef"),
      options()
    ).state;
    expect(
      marked.players.find((player) => player.id === "player-a")?.counters?.food
    ).toBe(8);
  });

  it("destroys an ankle-carrying sharer for Chihuahua", () => {
    const state = makeState([
      makeRacer("dog", "chihuahua", 10),
      makeRacer("other", "nobody", 10, "player-b")
    ]);
    const ankles = engine.processEvent(
      state,
      event("BEFORE_RACE", {}),
      options()
    ).state;
    const result = engine.processEvent(
      ankles,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["dog", "other"], position: 10 },
        "other"
      ),
      options()
    ).state;
    expect(racerOf(result, "other")?.eliminated).toBe(true);
    expect(positionOf(result, "dog")).toBe(16);
    expect(
      result.players.find((player) => player.id === "player-b")?.counters?.ankle
    ).toBe(0);
  });

  it("resolves Chimera, Crusader, and Death Worm battles", () => {
    const chimera = makeState([
      makeRacer("chim", "chimera", 10),
      makeRacer("other", "nobody", 10, "player-b")
    ]);
    const won = engine.processEvent(
      chimera,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["chim", "other"], position: 10 },
        "other"
      ),
      options({}, scriptedRandom([10, 1]))
    ).state;
    expect(positionOf(won, "chim")).toBe(13);

    const crusader = makeState([
      makeRacer("cru", "crusader", 10),
      makeRacer("other", "nobody", 10, "player-b")
    ]);
    const point = engine.processEvent(
      crusader,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["cru", "other"], position: 10 },
        "other"
      ),
      options({}, scriptedRandom([6, 1]))
    ).state;
    expect(
      point.players.find((player) => player.id === "player-a")?.score
    ).toBe(1);

    const worm = makeState([
      makeRacer("worm", "death_worm", 10),
      makeRacer("other", "nobody", 10, "player-b")
    ]);
    const killed = engine.processEvent(
      worm,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["worm", "other"], position: 10 },
        "other"
      ),
      options({}, scriptedRandom([6, 1]))
    ).state;
    expect(racerOf(killed, "other")?.eliminated).toBe(true);
    expect(positionOf(killed, "worm")).toBe(13);
  });

  it("destroys a Crocodile sharer and rolls a d6", () => {
    const state = makeState([
      makeRacer("croc", "crocodile", 10),
      makeRacer("other", "nobody", 10, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["croc", "other"], position: 10 },
        "other"
      ),
      options({ decide: () => true }, scriptedRandom([5]))
    ).state;
    expect(racerOf(result, "other")?.eliminated).toBe(true);
    expect(positionOf(result, "croc")).toBe(15);
  });

  it("lets Cleric advance 10 and push a sharer back 3", () => {
    const state = makeState([
      makeRacer("cleric", "cleric", 10),
      makeRacer("one", "nobody", 10, "player-b"),
      makeRacer("two", "nobody", 10, "player-c")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["cleric", "one", "two"], position: 10 },
        "one"
      ),
      options({
        decide: () => ({
          activate: true,
          parameters: { targetRacerId: "two" }
        })
      })
    ).state;
    expect(positionOf(result, "cleric")).toBe(20);
    expect(positionOf(result, "two")).toBe(7);
  });

  it("lets Cupid advance when a male and female share a space", () => {
    const state = makeState([
      makeRacer("cupid", "cupid", 10),
      makeRacer("woman", "amazon", 10, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["cupid", "woman"], position: 10 },
        "woman"
      ),
      options({ decide: () => true })
    ).state;
    expect(positionOf(result, "cupid")).toBe(15);
  });

  it("moves Dame to the next marked space only against a male", () => {
    const male = makeState([
      makeRacer("dame", "dame", 10),
      makeRacer("man", "achilles", 10, "player-b")
    ]);
    const jumped = engine.processEvent(
      male,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["dame", "man"], position: 10 },
        "man"
      ),
      options()
    ).state;
    expect(positionOf(jumped, "dame")).toBe(15);

    const female = makeState([
      makeRacer("dame", "dame", 10),
      makeRacer("woman", "cheerleader", 10, "player-b")
    ]);
    const stepped = engine.processEvent(
      female,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["dame", "woman"], position: 10 },
        "woman"
      ),
      options()
    ).state;
    expect(positionOf(stepped, "dame")).toBe(11);
  });

  it("lets the Dancing Hut send a guessing player forward", () => {
    const state = makeState([
      makeRacer("hut", "dancing_hut", 10),
      makeRacer("other", "nobody", 10, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["hut", "other"], position: 10 },
        "other"
      ),
      options(
        {
          decide: () => ({
            activate: true,
            parameters: { targetPlayerId: "player-b" }
          })
        },
        scriptedRandom([6, 6])
      )
    ).state;
    expect(positionOf(result, "other")).toBe(16);
  });

  it("lets the Coyote lose food on a marked space", () => {
    const state = makeState([
      makeRacer("yote", "coyote", 5, "player-a", {
        temporaryData: {}
      })
    ]);
    state.players[0]!.counters = { food: 2 };
    const result = engine.processEvent(
      state,
      event("MARKED_SPACE", { racerId: "yote", position: 5 }, "yote"),
      options()
    ).state;
    expect(
      result.players.find((player) => player.id === "player-a")?.counters?.food
    ).toBe(1);
  });
});

describe("second-batch turn-end, pass, and finish abilities", () => {
  it("lets Clown switch racer cards with an opponent", () => {
    const state = makeState([
      makeRacer("clown", "clown", 5),
      makeRacer("other", "nobody", 8, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event("RACER_TURN_ENDED", { racerId: "clown" }, "clown"),
      options({
        decide: () => ({
          activate: true,
          parameters: { targetRacerId: "other" }
        })
      })
    ).state;
    expect(racerOf(result, "clown")?.ownerId).toBe("player-b");
    expect(racerOf(result, "other")?.ownerId).toBe("player-a");
  });

  it("has Clownfish switch with its sharer and advance 1", () => {
    const state = makeState([
      makeRacer("fish", "clownfish", 10),
      makeRacer("other", "nobody", 10, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event("RACER_TURN_ENDED", { racerId: "fish" }, "fish"),
      options()
    ).state;
    expect(racerOf(result, "fish")?.ownerId).toBe("player-b");
    expect(positionOf(result, "fish")).toBe(11);
  });

  it("lets Cobra destroy a racer exactly two spaces ahead", () => {
    const state = makeState([
      makeRacer("cobra", "cobra", 10),
      makeRacer("victim", "nobody", 12, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "RACER_STOPPED",
        { racerId: "victim", position: 12 },
        "victim"
      ),
      options()
    ).state;
    expect(racerOf(result, "victim")?.eliminated).toBe(true);
    expect(positionOf(result, "cobra")).toBe(13);
  });

  it("lets Cockroach roll on a share and skip its next turn in the lead", () => {
    const state = makeState([
      makeRacer("roach", "cockroach", 10),
      makeRacer("other", "nobody", 5, "player-b")
    ]);
    const rolled = engine.processEvent(
      state,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["roach", "other"], position: 10 },
        "other"
      ),
      options({ decide: () => true }, scriptedRandom([10]))
    ).state;
    expect(positionOf(rolled, "roach")).toBe(20);
    expect(racerOf(rolled, "roach")?.temporaryData.cockroachSkipTurn).toBe(
      true
    );

    const skipped = engine.processEvent(
      rolled,
      event("RACER_TURN_STARTED", { racerId: "roach" }, "roach"),
      options()
    ).state;
    expect(skipped.currentRace?.turnStage).toBe("TURN_COMPLETE");
  });

  it("holds Cocoon still and advances it when passed", () => {
    const state = makeState([makeRacer("cocoon", "cocoon", 15)]);
    const held = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "cocoon" }, "cocoon"),
      options()
    ).state;
    expect(held.currentRace?.turnStage).toBe("TURN_COMPLETE");

    const passed = engine.processEvent(
      state,
      event(
        "RACER_PASSED",
        { racerId: "other", passedRacerId: "cocoon" },
        "other"
      ),
      options()
    ).state;
    expect(positionOf(passed, "cocoon")).toBe(19);
  });

  it("has Cop hand out speeding tickets and slow the offender", () => {
    const state = makeState([
      makeRacer("cop", "cop", 5),
      makeRacer("passer", "nobody", 10, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "RACER_PASSED",
        { racerId: "passer", passedRacerId: "cop" },
        "passer"
      ),
      options()
    ).state;
    expect(positionOf(result, "cop")).toBe(9);
    expect(
      result.players.find((player) => player.id === "player-b")?.counters
        ?.speeding_ticket
    ).toBe(1);
    expect(engine.getMainMoveModifier(result, "passer", options())).toBe(-1);
  });

  it("lets Daredevil roll a d4 and claim its finish bonus", () => {
    const state = makeState([makeRacer("devil", "daredevil", 5)]);
    const rolled = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "devil" }, "devil"),
      options({}, scriptedRandom([3]))
    ).state;
    expect(rolled.currentRace?.mainMoveOverride).toBe(3);

    const placed = {
      ...rolled,
      currentRace: {
        ...rolled.currentRace!,
        placements: [
          {
            racerInstanceId: "devil",
            playerId: "player-a",
            position: 1,
            pointsAwarded: 5
          }
        ]
      }
    };
    const finished = engine.processEvent(
      placed,
      event("RACER_FINISHED", { racerId: "devil" }, "devil"),
      options()
    ).state;
    expect(
      finished.players.find((player) => player.id === "player-a")?.score
    ).toBe(10);
  });

  it("lets Dark Elf advance only on an odd d12", () => {
    const state = makeState([makeRacer("elf", "dark_elf", 5)]);
    const even = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "elf" }, "elf"),
      options({}, scriptedRandom([4]))
    ).state;
    expect(even.currentRace?.mainMoveOverride).toBe(0);

    const odd = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "elf" }, "elf"),
      options({}, scriptedRandom([5]))
    ).state;
    expect(odd.currentRace?.mainMoveOverride).toBe(5);
  });

  it("lets Dealer advance twice a discarded card's cost", () => {
    const state = makeState([makeRacer("dealer", "dealer", 5)]);
    const result = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "dealer" }, "dealer"),
      options({}, scriptedRandom([3]))
    ).state;
    expect(result.currentRace?.mainMoveOverride).toBe(6);
  });
});

describe("second-batch engine interactions", () => {
  it("lets Cicada jump 15 but lose its next four turns", () => {
    const state = makeState([makeRacer("cicada", "cicada", 10)]);
    let current = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "cicada" }, "cicada"),
      options({ decide: () => true })
    ).state;
    expect(current.currentRace?.mainMoveOverride).toBe(15);
    expect(racerOf(current, "cicada")?.temporaryData.cicadaSkipTurns).toBe(4);

    for (let turn = 0; turn < 4; turn += 1) {
      current = engine.processEvent(
        current,
        event("RACER_TURN_STARTED", { racerId: "cicada" }, "cicada"),
        options()
      ).state;
      expect(current.currentRace?.turnStage).toBe("TURN_COMPLETE");
      current = {
        ...current,
        currentRace: {
          ...current.currentRace!,
          turnStage: "AWAITING_ROLL"
        }
      };
    }
    expect(racerOf(current, "cicada")?.temporaryData.cicadaSkipTurns).toBe(0);
  });

  it("makes Cthulhu stop at the finish line once and awaken later", () => {
    const state = makeState([makeRacer("cthulhu", "cthulhu", 25)]);
    expect(engine.shouldStopBeforeFinish(state, "cthulhu")).toBe(true);

    const approached = moveAndResolve(state, "cthulhu", 10);
    expect(positionOf(approached, "cthulhu")).toBe(31);
    expect(
      racerOf(approached, "cthulhu")?.temporaryData.cthulhuExtraFinishDone
    ).toBe(true);

    const stopped = engine.processEvent(
      state,
      event(
        "RACER_STOPPED",
        { racerId: "cthulhu", position: 31, sharedWithRacerIds: [] },
        "cthulhu"
      ),
      options()
    ).state;
    expect(
      racerOf(stopped, "cthulhu")?.temporaryData.cthulhuExtraFinishDone
    ).toBe(true);
    expect(engine.shouldStopBeforeFinish(stopped, "cthulhu")).toBe(false);

    const awakened = engine.processEvent(
      stopped,
      event("RACER_FINISHED", { racerId: "other" }, "other"),
      options()
    ).state;
    expect(racerOf(awakened, "cthulhu")?.temporaryData.cthulhuAwakened).toBe(
      true
    );
    const advanced = engine.processEvent(
      awakened,
      event("BEFORE_MAIN_MOVE", { racerId: "cthulhu" }, "cthulhu"),
      options({ decide: () => true })
    ).state;
    expect(advanced.currentRace?.mainMoveOverride).toBe(6);
  });

  it("bounces other racers off the finish while Cultist is racing", () => {
    const state = makeState([
      makeRacer("cultist", "cultist", 0, "player-b"),
      makeRacer("mover", "nobody", 29)
    ]);
    expect(engine.getFinishRequirement(state, "mover")).toBe("BOUNCE");
    const moved = moveAndResolve(state, "mover", 5);
    expect(positionOf(moved, "mover")).toBe(30);
    expect(racerOf(moved, "mover")?.finished).toBe(false);
  });

  it("rotates racer ownership without changing positions for Chaos", () => {
    const state = makeState([
      makeRacer("one", "chaos", 5, "player-a"),
      makeRacer("two", "nobody", 9, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event("MARKED_SPACE", { racerId: "one", position: 5 }, "one"),
      options({ decide: () => true })
    ).state;
    expect(positionOf(result, "one")).toBe(5);
    expect(racerOf(result, "one")?.ownerId).toBe("player-b");
    expect(racerOf(result, "two")?.ownerId).toBe("player-c");
  });
});describe("second-batch remaining checks", () => {
  it("has Chicken roll a d8 instead of its main roll", () => {
    const state = makeState([makeRacer("chick", "chicken", 5)]);
    const result = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "chick" }, "chick"),
      options({}, scriptedRandom([7]))
    ).state;
    expect(result.currentRace?.mainMoveOverride).toBe(7);
    expect(result.currentRace?.skipRoll).toBe(true);
  });

  it("has Chicken move back 1 when it shares a space", () => {
    const state = makeState([
      makeRacer("chick", "chicken", 10),
      makeRacer("other", "nobody", 10, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event(
        "RACERS_SHARE_SPACE",
        { racerIds: ["chick", "other"], position: 10 },
        "other"
      ),
      options()
    ).state;
    expect(positionOf(result, "chick")).toBe(9);
  });

  it("lets Chinese Dragon move another racer to 12 and skip its turn", () => {
    const state = makeState([
      makeRacer("dragon", "chinese_dragon", 5),
      makeRacer("other", "nobody", 20, "player-b")
    ]);
    const result = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "dragon" }, "dragon"),
      options({
        decide: () => ({
          activate: true,
          parameters: { targetRacerId: "other" }
        })
      })
    ).state;
    expect(positionOf(result, "other")).toBe(12);
    expect(result.currentRace?.turnStage).toBe("TURN_COMPLETE");
  });

  it("does not skip the Chinese Dragon's turn without a target", () => {
    const state = makeState([makeRacer("dragon", "chinese_dragon", 5)]);
    const result = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "dragon" }, "dragon"),
      options()
    ).state;
    expect(result.currentRace?.turnStage).not.toBe("TURN_COMPLETE");
  });
});describe("second-batch cricket", () => {
  it("lets Cricket roll 1d4 plus 2 instead of its turn", () => {
    const state = makeState([makeRacer("cricket", "cricket", 5)]);
    const result = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "cricket" }, "cricket"),
      options({ decide: () => true }, scriptedRandom([4]))
    ).state;
    expect(result.currentRace?.mainMoveOverride).toBe(6);
    expect(result.currentRace?.skipRoll).toBe(true);
  });
});