import { describe, expect, it } from "vitest";
import type { TrackDefinition, TrackSpace } from "@magical-athlete/game-data";
import {
  ALT_CUSTOM_ABILITY_DEFINITIONS,
  ALT_CUSTOM_RACERS,
  ALT_CUSTOM_RACER_IDS,
  altCustomAbilityId,
  getAltDraftRacerIds,
} from "@magical-athlete/game-data";
import type {
  AbilityTrigger,
  GameState,
  RacerState,
} from "@magical-athlete/shared";
import { createInitialGameState } from "../state/create-game";
import { SeededRandomSource } from "../rng/random";
import { moveRacer } from "../movement/central-movement-engine";
import { AbilityEngine } from "./engine";
import type { AbilityContext, AbilityEvent } from "./types";
import { createDefaultAbilityRegistry } from "./register-handlers";
import * as handlers from "./handlers/alt-custom";

const spaces: TrackSpace[] = Array.from({ length: 33 }, (_, index) => ({
  index,
  type: index === 0 ? "START" : index === 32 ? "FINISH" : "NORMAL",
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
    spaceCoordinates: [],
  },
  verificationStatus: "VERIFIED",
  enabled: true,
  sourceNotes: ["Synthetic test track."],
};

function makeRacer(
  instanceId: string,
  racerId: string,
  position: number,
  ownerId = "player-a",
  extra: Partial<RacerState> = {},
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
    ...extra,
  };
}

function makeState(racers: RacerState[]): GameState {
  const base = createInitialGameState({
    id: "game-alt-custom-test",
    settings: {
      mode: "STANDARD",
      maxPlayers: 3,
      trackSequence: ["mild_mile"],
      scoringTable: [5, 3, 2, 1],
      allowBots: true,
      privateRoom: true,
      expansionSet: "original",
    },
    players: [
      { id: "player-a", name: "Alice", type: "HUMAN" },
      { id: "player-b", name: "Bob", type: "HUMAN" },
      { id: "player-c", name: "Carol", type: "HUMAN" },
    ],
    seed: "alt-custom-test",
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
      startingPlayerId: "player-a",
    },
  };
}

function event(
  type: string,
  data: Record<string, unknown>,
  actorRacerId?: string,
): AbilityEvent {
  return {
    id: `event-${type}`,
    type,
    data,
    ...(actorRacerId === undefined ? {} : { actorRacerId }),
    resolutionChainId: "chain-1",
  };
}

function trigger(
  racerId: string,
  abilityId: string,
  parameters: Record<string, unknown> = {},
): AbilityTrigger {
  return {
    id: `trigger-${abilityId}`,
    abilityId,
    ownerRacerId: racerId,
    triggeringEvent: "TEST",
    priority: 0,
    optional: false,
    parameters,
    resolutionChainId: "chain-1",
  };
}

function context(
  state: GameState,
  racerId: string,
  abilityId: string,
  inputEvent: AbilityEvent,
  options: {
    parameters?: Record<string, unknown>;
    faces?: number[];
  } = {},
): AbilityContext {
  const owner = state.currentRace!.racers.find(
    (racer) => racer.instanceId === racerId,
  )!;
  let faceIndex = 0;
  const faces = options.faces ?? [1];
  return {
    state,
    track: testTrack,
    trigger: trigger(racerId, abilityId, options.parameters),
    event: inputEvent,
    owner,
    random: {
      rollDie: () => faces[Math.min(faceIndex++, faces.length - 1)]!,
    },
  };
}

function positionOf(state: GameState, instanceId: string): number | undefined {
  return state.currentRace?.racers.find(
    (racer) => racer.instanceId === instanceId,
  )?.position;
}

function racerOf(state: GameState, instanceId: string) {
  return state.currentRace!.racers.find(
    (racer) => racer.instanceId === instanceId,
  )!;
}

const engine = new AbilityEngine(createDefaultAbilityRegistry());

describe("alt custom registry", () => {
  it("registers every alt handler and covers every implemented card", () => {
    const registry = createDefaultAbilityRegistry();
    const missing = ALT_CUSTOM_ABILITY_DEFINITIONS.filter(
      (definition) => registry.getHandler(definition.handler) === undefined,
    );
    expect(missing).toEqual([]);
    expect(new Set(ALT_CUSTOM_RACER_IDS).size).toBe(27);
    for (const racer of Object.values(ALT_CUSTOM_RACERS)) {
      if (racer.implementationStatus === "IMPLEMENTED") {
        expect(
          ALT_CUSTOM_ABILITY_DEFINITIONS.some(
            (definition) => definition.racerId === racer.id,
          ),
        ).toBe(true);
        expect(racer.abilityId).toBe(
          altCustomAbilityId(racer.id as (typeof ALT_CUSTOM_RACER_IDS)[number]),
        );
      }
    }
  });

  it("keeps blocked cards out of the draft pool", () => {
    const draftable = getAltDraftRacerIds();
    expect(draftable).toHaveLength(24);
    expect(draftable).not.toContain("agent_f");
    expect(draftable).not.toContain("dust_bunnies");
    expect(draftable).not.toContain("princess_alt");
  });
});

describe("alt custom abilities", () => {
  it("Cupid pairs two racers two spaces apart and blocks separating moves", () => {
    const state = makeState([
      makeRacer("cupid", "cupid_alt", 6),
      makeRacer("a", "nobody", 4, "player-b"),
      makeRacer("b", "nobody", 8, "player-c"),
    ]);
    const effects = handlers.altCupidLoveTriangle(
      context(
        state,
        "cupid",
        "alt_custom_cupid_alt_main",
        event("BEFORE_MAIN_MOVE", { racerId: "cupid" }, "cupid"),
        { parameters: { targetRacerId: "a" } },
      ),
    );
    expect(effects.some((effect) => effect.type === "WARP_RACER")).toBe(true);
    expect(
      effects.filter((effect) => effect.type === "SET_TEMPORARY_DATA"),
    ).toHaveLength(2);

    const linked = {
      ...state,
      currentRace: {
        ...state.currentRace!,
        racers: state.currentRace!.racers.map((racer) =>
          racer.instanceId === "a"
            ? { ...racer, temporaryData: { loveTrianglePartner: "b" } }
            : racer.instanceId === "b"
              ? { ...racer, temporaryData: { loveTrianglePartner: "a" } }
              : racer,
        ),
      },
    };
    const blocked = moveRacer(
      linked,
      {
        racerInstanceId: "a",
        amount: 7,
        movementType: "MAIN_MOVE",
        countsAsMove: true,
        countsForPassing: true,
        triggersOnStop: false,
        resolutionChainId: "chain",
      },
      testTrack,
    );
    expect(positionOf(blocked.state, "a")).toBe(4);
  });

  it("Cupid asks the table to choose one racer through a pending decision", () => {
    const state = makeState([
      makeRacer("cupid", "cupid_alt", 6),
      makeRacer("a", "nobody", 4, "player-b"),
      makeRacer("b", "nobody", 8, "player-c"),
    ]);
    const result = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "cupid" }, "cupid"),
      {
        track: testTrack,
        random: new SeededRandomSource("cupid"),
        decide: () => true,
        suspendOnDecision: false,
      },
    );
    expect(result.state.pendingActions).toHaveLength(1);
    expect(result.state.pendingActions[0]!.parameters.parameterName).toBe(
      "targetRacerId",
    );
  });

  it("Deep Dive skips the roll and ignores stop effects", () => {
    const state = makeState([makeRacer("dive", "deep_dive", 3)]);
    const effects = handlers.altDeepDive(
      context(
        state,
        "dive",
        "alt_custom_deep_dive_main",
        event("BEFORE_MAIN_MOVE", { racerId: "dive" }, "dive"),
      ),
    );
    expect(effects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "SET_MAIN_MOVE_AMOUNT",
          amount: 3,
        }),
        expect.objectContaining({ type: "SKIP_ROLL" }),
      ]),
    );
  });

  it("Dr. Acula steals a space from a passed racer", () => {
    const state = makeState([
      makeRacer("acula", "dr_acula", 10),
      makeRacer("prey", "nobody", 8, "player-b"),
    ]);
    const effects = handlers.altDrAculaBite(
      context(
        state,
        "acula",
        "alt_custom_dr_acula_main",
        event(
          "RACER_PASSED",
          { racerId: "acula", passedRacerId: "prey" },
          "acula",
        ),
      ),
    );
    expect(effects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "MOVE_RACER",
          racerInstanceId: "prey",
          amount: -1,
        }),
        expect.objectContaining({
          type: "MOVE_RACER",
          racerInstanceId: "acula",
          amount: 1,
        }),
      ]),
    );
  });

  it("OoooooooooZe drags every other racer to its space on a 1", () => {
    const state = makeState([
      makeRacer("ooze", "ooze", 7),
      makeRacer("a", "nobody", 2, "player-b"),
      makeRacer("b", "nobody", 12, "player-c"),
    ]);
    const effects = handlers.altOozeSticky(
      context(
        state,
        "ooze",
        "alt_custom_ooze_main",
        event("MAIN_MOVE_ROLLED", { rollerRacerId: "ooze", roll: 1 }, "ooze"),
      ),
    );
    expect(effects).toHaveLength(2);
    for (const effect of effects) {
      expect(effect).toMatchObject({ type: "WARP_RACER", toPosition: 7 });
    }
  });

  it("Bride warps a trailing racer to the next racer and follows", () => {
    const state = makeState([
      makeRacer("bride", "bride_alt", 8),
      makeRacer("behind", "nobody", 4, "player-b"),
      makeRacer("ahead", "nobody", 10, "player-c"),
    ]);
    const effects = handlers.altBrideBouquet(
      context(
        state,
        "bride",
        "alt_custom_bride_alt_main",
        event("BEFORE_MAIN_MOVE", { racerId: "bride" }, "bride"),
        { parameters: { targetRacerId: "behind" } },
      ),
    );
    expect(effects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "WARP_RACER",
          racerInstanceId: "behind",
          toPosition: 10,
        }),
        expect.objectContaining({
          type: "MOVE_RACER",
          racerInstanceId: "bride",
          amount: 6,
        }),
        expect.objectContaining({ type: "SKIP_MAIN_MOVE" }),
      ]),
    );
  });

  it("Caterpillar trips itself, then adds 4 after standing up", () => {
    const state = makeState([makeRacer("cat", "caterpillar_alt", 4)]);
    const first = handlers.altCaterpillarCocoon(
      context(
        state,
        "cat",
        "alt_custom_caterpillar_alt_main",
        event("BEFORE_MAIN_MOVE", { racerId: "cat" }, "cat"),
      ),
    );
    expect(first).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "TRIP_RACER" }),
        expect.objectContaining({ type: "SKIP_MAIN_MOVE" }),
      ]),
    );

    const armed = {
      ...state,
      currentRace: {
        ...state.currentRace!,
        racers: state.currentRace!.racers.map((racer) =>
          racer.instanceId === "cat"
            ? { ...racer, temporaryData: { cocoonBonus: true } }
            : racer,
        ),
      },
    };
    const second = handlers.altCaterpillarCocoon(
      context(
        armed,
        "cat",
        "alt_custom_caterpillar_alt_main",
        event("BEFORE_MAIN_MOVE", { racerId: "cat" }, "cat"),
      ),
    );
    expect(second).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "MODIFY_MAIN_MOVE", amount: 4 }),
      ]),
    );
  });

  it("Robert swaps his roll into the leader's movement", () => {
    const state = makeState([
      makeRacer("robert", "robert", 6),
      makeRacer("leader", "nobody", 12, "player-b"),
    ]);
    const marked = {
      ...state,
      currentRace: {
        ...state.currentRace!,
        racers: state.currentRace!.racers.map((racer) =>
          racer.instanceId === "robert"
            ? { ...racer, temporaryData: { timeTravelTarget: "leader" } }
            : racer,
        ),
      },
    };
    const effects = handlers.altRobertTimeTravelApply(
      context(
        marked,
        "robert",
        "alt_custom_robert_apply",
        event(
          "MAIN_MOVE_ROLLED",
          { rollerRacerId: "robert", roll: 3 },
          "robert",
        ),
        {},
      ),
    );
    expect(effects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "MOVE_RACER",
          racerInstanceId: "leader",
          amount: -3,
        }),
        expect.objectContaining({
          type: "MOVE_RACER",
          racerInstanceId: "robert",
          amount: 3,
        }),
        expect.objectContaining({ type: "SKIP_MAIN_MOVE" }),
      ]),
    );
  });

  it("The Scottish stands up on an even Freedom roll", () => {
    const state = makeState([
      makeRacer("scot", "the_scottish", 4, "player-a", { tripped: true }),
    ]);
    const effects = handlers.altScottishFreedom(
      context(
        state,
        "scot",
        "alt_custom_the_scottish_main",
        event("RACER_TRIPPED", { racerId: "scot" }, "scot"),
        { faces: [4] },
      ),
    );
    expect(effects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "CLEAR_TRIP",
          racerInstanceId: "scot",
        }),
        expect.objectContaining({
          type: "SET_TEMPORARY_DATA",
          key: "freedomRolled",
        }),
      ]),
    );
  });

  it("Chibi Totoro stands a tripped racer up and advances", () => {
    const state = makeState([
      makeRacer("chibi", "chibi_totoro", 5),
      makeRacer("sleepy", "nobody", 5, "player-b", { tripped: true }),
    ]);
    const effects = handlers.altChibiTotoroNeighbourly(
      context(
        state,
        "chibi",
        "alt_custom_chibi_totoro_main",
        event("RACER_STOPPED", { racerId: "chibi", position: 5 }, "chibi"),
      ),
    );
    expect(effects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "CLEAR_TRIP",
          racerInstanceId: "sleepy",
        }),
        expect.objectContaining({
          type: "MOVE_RACER",
          racerInstanceId: "chibi",
          amount: 1,
        }),
      ]),
    );
  });

  it("Totoro advances when a roll matches the previous die", () => {
    const state = makeState([makeRacer("totoro", "totoro", 4)]);
    const withPrevious = {
      ...state,
      currentRace: { ...state.currentRace!, previousRoll: 4 },
    };
    const effects = handlers.altTotoroBusStop(
      context(
        withPrevious,
        "totoro",
        "alt_custom_totoro_main",
        event("MAIN_MOVE_ROLLED", { rollerRacerId: "other", roll: 4 }),
      ),
    );
    expect(effects).toEqual([
      expect.objectContaining({
        type: "MOVE_RACER",
        racerInstanceId: "totoro",
        amount: 1,
      }),
    ]);
  });

  it("Groom keeps the best of his rerolls", () => {
    const state = makeState([
      makeRacer("groom_alt", "groom_alt", 4),
      makeRacer("a", "nobody", 8, "player-b"),
      makeRacer("b", "nobody", 12, "player-c"),
    ]);
    const effects = handlers.altGroomRerolls(
      context(
        state,
        "groom_alt",
        "alt_custom_groom_main",
        event(
          "MAIN_MOVE_ROLLED",
          { rollerRacerId: "groom_alt", roll: 2 },
          "groom_alt",
        ),
        { faces: [3, 6] },
      ),
    );
    expect(effects).toEqual([
      expect.objectContaining({ type: "SET_MAIN_MOVE_AMOUNT", amount: 6 }),
    ]);
  });

  it("Zombie Luchador gains 1 per racer ahead", () => {
    const state = makeState([
      makeRacer("zombie", "zombie_luchador", 4),
      makeRacer("a", "nobody", 8, "player-b"),
      makeRacer("b", "nobody", 12, "player-c"),
    ]);
    const effects = handlers.altZombieLuchadorModifier(
      context(
        state,
        "zombie",
        "alt_custom_zombie_luchador_main",
        event("MAIN_MOVE_MODIFIER", { targetRacerId: "zombie" }),
      ),
    );
    expect(effects).toEqual([
      expect.objectContaining({ type: "MODIFY_MAIN_MOVE", amount: 2 }),
    ]);
  });

  it("Uncle Jester rotates racer ownership", () => {
    const state = makeState([
      makeRacer("jester", "uncle_jester", 4),
      makeRacer("a", "nobody", 8, "player-b"),
    ]);
    const effects = handlers.altUncleJesterSwitcheroo(
      context(
        state,
        "jester",
        "alt_custom_uncle_jester_main",
        event("RACER_TURN_ENDED", { racerId: "jester" }, "jester"),
      ),
    );
    expect(effects).toEqual([
      expect.objectContaining({ type: "ROTATE_RACER_OWNERS" }),
    ]);
  });

  it("My Mum places a curse counter on her space", () => {
    const state = makeState([makeRacer("mum", "my_mum", 7)]);
    const effects = handlers.altMyMumCursed(
      context(
        state,
        "mum",
        "alt_custom_my_mum_main",
        event("RACER_TURN_ENDED", { racerId: "mum" }, "mum"),
      ),
    );
    expect(effects).toEqual([
      expect.objectContaining({
        type: "PLACE_COUNTER",
        kind: "curse",
        position: 7,
      }),
    ]);
  });

  it("Werewolf doubles odd rolls and trips on even rolls", () => {
    const state = makeState([makeRacer("wolf", "werewolf", 4)]);
    const odd = handlers.altWerewolfFullMoon(
      context(
        state,
        "wolf",
        "alt_custom_werewolf_main",
        event("MAIN_MOVE_ROLLED", { rollerRacerId: "wolf", roll: 3 }, "wolf"),
      ),
    );
    expect(odd).toEqual([
      expect.objectContaining({ type: "SET_MAIN_MOVE_AMOUNT", amount: 6 }),
    ]);

    const even = handlers.altWerewolfFullMoon(
      context(
        state,
        "wolf",
        "alt_custom_werewolf_main",
        event("MAIN_MOVE_ROLLED", { rollerRacerId: "wolf", roll: 4 }, "wolf"),
      ),
    );
    expect(even).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "SET_MAIN_MOVE_AMOUNT", amount: 0 }),
        expect.objectContaining({ type: "SET_TRIP_AFTER_MOVE" }),
      ]),
    );
  });

  it("Caveman evolves 1, 2, 3 and never exceeds 6", () => {
    const state = makeState([makeRacer("caveman", "caveman", 0)]);
    let data: Record<string, unknown> = { cavemanDie: 1 };
    const seen: number[] = [];
    for (let turn = 0; turn < 7; turn += 1) {
      const current = {
        ...state,
        currentRace: {
          ...state.currentRace!,
          racers: state.currentRace!.racers.map((racer) =>
            racer.instanceId === "caveman"
              ? { ...racer, temporaryData: data }
              : racer,
          ),
        },
      };
      const effects = handlers.altCavemanEvolve(
        context(
          current,
          "caveman",
          "alt_custom_caveman_main",
          event("BEFORE_MAIN_MOVE", { racerId: "caveman" }, "caveman"),
        ),
      );
      const move = effects.find(
        (effect) => effect.type === "SET_MAIN_MOVE_AMOUNT",
      ) as { amount: number };
      seen.push(move.amount);
      const next = effects.find(
        (effect) =>
          effect.type === "SET_TEMPORARY_DATA" && effect.key === "cavemanDie",
      ) as { value: number };
      data = { cavemanDie: next.value };
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 6]);
  });

  it("Elephant reuses the previous die", () => {
    const state = makeState([makeRacer("elephant", "elephant", 4)]);
    const withPrevious = {
      ...state,
      currentRace: { ...state.currentRace!, previousRoll: 5 },
    };
    const effects = handlers.altElephantNeverForget(
      context(
        withPrevious,
        "elephant",
        "alt_custom_elephant_main",
        event("BEFORE_MAIN_MOVE", { racerId: "elephant" }, "elephant"),
      ),
    );
    expect(effects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "SET_MAIN_MOVE_AMOUNT", amount: 5 }),
        expect.objectContaining({ type: "SKIP_ROLL" }),
      ]),
    );
  });

  it("Tim Reaper's penalty can push a roll below zero", () => {
    const state = makeState([
      makeRacer("reaper", "tim_reaper", 4),
      makeRacer("victim", "nobody", 8, "player-b"),
    ]);
    const marked = {
      ...state,
      currentRace: {
        ...state.currentRace!,
        racers: state.currentRace!.racers.map((racer) =>
          racer.instanceId === "victim"
            ? { ...racer, temporaryData: { timReaperPenalty: 2 } }
            : racer,
        ),
      },
    };
    const effects = handlers.altTimReaperPenalty(
      context(
        marked,
        "reaper",
        "alt_custom_tim_reaper_penalty",
        event("MAIN_MOVE_ROLLED", { rollerRacerId: "victim", roll: 1 }),
      ),
    );
    expect(effects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "SET_MAIN_MOVE_AMOUNT",
          racerInstanceId: "victim",
          amount: 0,
        }),
        expect.objectContaining({
          type: "MOVE_RACER",
          racerInstanceId: "victim",
          amount: -1,
        }),
      ]),
    );
  });
});

describe("alt custom engine integration", () => {
  it("Spaceman starts on the finish and races backward", () => {
    const state = makeState([makeRacer("spaceman", "spaceman", 0)]);
    const setup = engine.processEvent(state, event("BEFORE_RACE", {}), {
      track: testTrack,
      random: new SeededRandomSource("spaceman"),
    });
    expect(positionOf(setup.state, "spaceman")).toBe(32);
    expect(
      racerOf(setup.state, "spaceman").temporaryData.reverseDirection,
    ).toBe(true);

    const moved = moveRacer(
      setup.state,
      {
        racerInstanceId: "spaceman",
        amount: 5,
        movementType: "MAIN_MOVE",
        countsAsMove: true,
        countsForPassing: true,
        triggersOnStop: false,
        resolutionChainId: "chain",
      },
      testTrack,
    );
    expect(positionOf(moved.state, "spaceman")).toBe(27);

    const finished = moveRacer(
      moved.state,
      {
        racerInstanceId: "spaceman",
        amount: 27,
        movementType: "MAIN_MOVE",
        countsAsMove: true,
        countsForPassing: true,
        triggersOnStop: false,
        resolutionChainId: "chain",
      },
      testTrack,
    );
    expect(positionOf(finished.state, "spaceman")).toBe(0);
    expect(racerOf(finished.state, "spaceman").finished).toBe(true);
  });

  it("Graboid ignores another player's forced move", () => {
    const state = makeState([
      makeRacer("graboid", "graboid", 8, "player-b", {
        temporaryData: { immovable: true },
      }),
      makeRacer("acula", "dr_acula", 10, "player-a"),
    ]);
    const result = engine.processEvent(
      state,
      event(
        "RACER_PASSED",
        { racerId: "acula", passedRacerId: "graboid" },
        "acula",
      ),
      { track: testTrack, random: new SeededRandomSource("graboid") },
    );
    expect(positionOf(result.state, "graboid")).toBe(8);
  });

  it("Hey There cannot be tripped", () => {
    const state = makeState([
      makeRacer("scary", "hey_there", 4, "player-a", {
        temporaryData: { tripImmune: true },
      }),
    ]);
    const result = engine.processEvent(
      state,
      event("RACER_TRIPPED", { racerId: "scary" }, "scary"),
      { track: testTrack, random: new SeededRandomSource("scary") },
    );
    expect(racerOf(result.state, "scary").tripped).toBe(false);
  });

  it("Curses push the landing racer back 2 per curse", () => {
    const base = makeState([
      makeRacer("mum", "my_mum", 4),
      makeRacer("walker", "nobody", 4, "player-b"),
    ]);
    const state = {
      ...base,
      currentRace: {
        ...base.currentRace!,
        boardCounters: [
          { id: "curse-8", kind: "curse", position: 8 },
          { id: "curse-8b", kind: "curse", position: 8 },
        ],
      },
    };
    const result = moveRacer(
      state,
      {
        racerInstanceId: "walker",
        amount: 4,
        movementType: "MAIN_MOVE",
        countsAsMove: true,
        countsForPassing: true,
        triggersOnStop: true,
        resolutionChainId: "chain",
      },
      testTrack,
    );
    expect(positionOf(result.state, "walker")).toBe(4);
  });
});
