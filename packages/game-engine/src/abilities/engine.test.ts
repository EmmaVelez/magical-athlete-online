import { describe, expect, it } from "vitest";
import type { TrackDefinition, TrackSpace } from "@magical-athlete/game-data";
import { ABILITY_DEFINITIONS } from "@magical-athlete/game-data";
import type { GameState, RacerState } from "@magical-athlete/shared";
import { createInitialGameState } from "../state/create-game";
import { SeededRandomSource } from "../rng/random";
import {
  AbilityDecisionRequiredError,
  AbilityEngine
} from "./engine";
import { createDefaultAbilityRegistry } from "./register-handlers";
import type { AbilityProcessOptions } from "./engine";
import type { AbilityEvent } from "./types";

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

function makeState(racers: RacerState[]): GameState {
  const base = createInitialGameState({
    id: "game-ability-test",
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
    seed: "ability-test"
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
  random = new SeededRandomSource("ability-test"),
  extra: Partial<AbilityProcessOptions> = {}
): AbilityProcessOptions {
  return { track: testTrack, random, ...extra };
}

/** Replays a fixed sequence of die faces through a RandomSource. */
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
  return state.currentRace?.racers.find((racer) => racer.instanceId === instanceId);
}

describe("ability registry", () => {
  it("has a registered handler for every ability definition", () => {
    const registry = createDefaultAbilityRegistry();

    const missing = ABILITY_DEFINITIONS.filter(
      (definition) => registry.getHandler(definition.handler) === undefined
    ).map((definition) => definition.handler);

    expect(missing).toEqual([]);
  });
});

describe("AbilityEngine simple movement abilities", () => {
  it("moves the Lackey 2 when another racer rolls a 6", () => {
    const state = makeState([
      makeRacer("lackey", "lackey", 2),
      makeRacer("roller", "nobody", 2, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "roller", roll: 6 }, "roller"),
      options()
    );

    expect(positionOf(result.state, "lackey")).toBe(4);
    expect(result.triggers.map((trigger) => trigger.abilityId)).toContain(
      "lackey_very_good_sire"
    );
  });

  it("does not move the Lackey on its own six", () => {
    const state = makeState([makeRacer("lackey", "lackey", 2)]);
    const result = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "lackey", roll: 6 }, "lackey"),
      options()
    );
    expect(positionOf(result.state, "lackey")).toBe(2);
  });

  it("makes another racer skip their main move and moves the Inchworm 1 on a 1", () => {
    const state = makeState([
      makeRacer("worm", "inchworm", 3),
      makeRacer("roller", "nobody", 2, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "roller", roll: 1 }, "roller"),
      options()
    );

    expect(positionOf(result.state, "worm")).toBe(4);
    expect(result.state.currentRace?.turnStage).toBe("TURN_COMPLETE");
  });

  it("sets the Skipper as the next player when anyone rolls a 1", () => {
    const state = makeState([makeRacer("skipper", "skipper", 3, "player-b")]);
    const result = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "roller", roll: 1 }, "roller"),
      options()
    );
    expect(result.state.currentRace?.nextPlayerIdOverride).toBe("player-b");
  });

  it("transmutes an Alchemist roll of 1 or 2 into a 4-space move", () => {
    const state = makeState([makeRacer("alchemist", "alchemist", 2)]);
    const result = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "alchemist", roll: 2 }, "alchemist"),
      options(undefined, { autoActivateOptional: true })
    );
    expect(result.state.currentRace?.mainMoveOverride).toBe(4);
  });

  it("does not offer Alchemist Transmute on a roll above 2", () => {
    const state = makeState([makeRacer("alchemist", "alchemist", 2)]);
    const result = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "alchemist", roll: 3 }, "alchemist"),
      options(undefined, { suspendOnDecision: true })
    );
    expect(result.pendingActions).toHaveLength(0);
    expect(result.state.currentRace?.mainMoveOverride).toBeUndefined();
  });

  it("doubles a Rocket Scientist roll and trips them afterwards", () => {
    const state = makeState([makeRacer("rocket", "rocket_scientist", 2)]);
    const result = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "rocket", roll: 3 }, "rocket"),
      options(undefined, { autoActivateOptional: true })
    );
    expect(result.state.currentRace?.mainMoveOverride).toBe(6);
    expect(result.state.currentRace?.tripAfterMove).toBe(true);
  });

  it("includes the roll and paused board state in an on-roll decision", () => {
    const state = makeState([makeRacer("alchemist", "alchemist", 2)]);
    const rollingState: GameState = {
      ...state,
      currentRace: {
        ...state.currentRace!,
        turnStage: "AWAITING_MOVE",
        activeRacerInstanceId: "alchemist",
        lastRoll: 2
      }
    };

    try {
      engine.processEvent(
        rollingState,
        event(
          "MAIN_MOVE_ROLLED",
          { rollerRacerId: "alchemist", roll: 2 },
          "alchemist"
        ),
        options(undefined, { suspendOnDecision: true })
      );
      throw new Error("Expected an ability decision");
    } catch (error) {
      expect(error).toBeInstanceOf(AbilityDecisionRequiredError);
      const decision = error as AbilityDecisionRequiredError;
      expect(decision.pending.parameters.roll).toBe(2);
      expect(decision.state?.currentRace?.lastRoll).toBe(2);
      expect(decision.state?.currentRace?.activeRacerInstanceId).toBe(
        "alchemist"
      );
    }
  });

  it("lets Legs skip rolling and move 5", () => {
    const state = makeState([makeRacer("legs", "legs", 2)]);
    const result = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "legs" }, "legs"),
      options(undefined, { autoActivateOptional: true })
    );
    expect(result.state.currentRace?.mainMoveOverride).toBe(5);
    expect(result.state.currentRace?.skipRoll).toBe(true);
  });

  it("does not offer Legs' Jog on another racer's turn", () => {
    const state = makeState([
      makeRacer("legs", "legs", 2, "player-a", {
        activeAbilities: ["legs_jog"]
      }),
      makeRacer("mover", "nobody", 2, "player-b")
    ]);

    expect(() =>
      engine.processEvent(
        state,
        event("BEFORE_MAIN_MOVE", { racerId: "mover" }, "mover"),
        options(undefined, { suspendOnDecision: true })
      )
    ).not.toThrow();
  });

  it("still offers Legs' Jog on its own turn", () => {
    const state = makeState([
      makeRacer("legs", "legs", 2, "player-a", {
        activeAbilities: ["legs_jog"]
      })
    ]);

    expect(() =>
      engine.processEvent(
        state,
        event("BEFORE_MAIN_MOVE", { racerId: "legs" }, "legs"),
        options(undefined, { suspendOnDecision: true })
      )
    ).toThrow(AbilityDecisionRequiredError);
  });
});

describe("AbilityEngine passing abilities", () => {
  it("trips the racer that passed the Banana", () => {
    const state = makeState([
      makeRacer("banana", "banana", 2),
      makeRacer("mover", "nobody", 3, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_PASSED", { racerId: "mover", passedRacerId: "banana" }, "mover"),
      options()
    );

    expect(racerOf(result.state, "mover")?.tripped).toBe(true);
    expect(racerOf(result.state, "banana")?.tripped).toBe(false);
  });

  it("moves the passing racer back 2 when they pass the Centaur", () => {
    const state = makeState([
      makeRacer("centaur", "centaur", 2),
      makeRacer("mover", "nobody", 5, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_PASSED", { racerId: "mover", passedRacerId: "centaur" }, "mover"),
      options()
    );

    expect(positionOf(result.state, "mover")).toBe(3);
    expect(positionOf(result.state, "centaur")).toBe(2);
  });
});

describe("AbilityEngine sharing abilities", () => {
  it("trips the other racer when Baba Yaga shares a space", () => {
    const state = makeState([
      makeRacer("baba", "baba_yaga", 4),
      makeRacer("other", "nobody", 4, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACERS_SHARE_SPACE", { racerIds: ["baba", "other"] }),
      options()
    );

    expect(racerOf(result.state, "other")?.tripped).toBe(true);
    expect(racerOf(result.state, "baba")?.tripped).toBe(false);
  });

  it("displaces the other racer one space behind Huge Baby", () => {
    const state = makeState([
      makeRacer("baby", "huge_baby", 5),
      makeRacer("other", "nobody", 5, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACERS_SHARE_SPACE", { racerIds: ["baby", "other"] }),
      options()
    );

    expect(positionOf(result.state, "other")).toBe(4);
    expect(positionOf(result.state, "baby")).toBe(5);
  });

  it("does not displace anyone while Huge Baby is on the Start space", () => {
    const state = makeState([
      makeRacer("baby", "huge_baby", 0),
      makeRacer("other", "nobody", 0, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACERS_SHARE_SPACE", { racerIds: ["baby", "other"] }),
      options()
    );

    expect(positionOf(result.state, "other")).toBe(0);
  });

  it("lets the Duelist duel a sharing racer and move the winner 2", () => {
    const state = makeState([
      makeRacer("duelist", "duelist", 4),
      makeRacer("other", "nobody", 4, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACERS_SHARE_SPACE", { racerIds: ["duelist", "other"] }),
      options(new SeededRandomSource("duel"), { autoActivateOptional: true })
    );

    const duelist = positionOf(result.state, "duelist");
    const other = positionOf(result.state, "other");
    expect(
      (duelist === 6 && other === 4) || (duelist === 4 && other === 6)
    ).toBe(true);
  });

  it("records a pending action when an optional duel is declined", () => {
    const state = makeState([
      makeRacer("duelist", "duelist", 4),
      makeRacer("other", "nobody", 4, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACERS_SHARE_SPACE", { racerIds: ["duelist", "other"] }),
      options(undefined, { decide: () => false })
    );

    expect(result.pendingActions).toHaveLength(1);
    expect(result.pendingActions[0]?.abilityId).toBe("duelist_duel");
    expect(positionOf(result.state, "duelist")).toBe(4);
    expect(result.state.pendingActions).toHaveLength(1);
  });

  it("surfaces an unanswered optional decision when suspension is enabled", () => {
    const state = makeState([
      makeRacer("duelist", "duelist", 4),
      makeRacer("other", "nobody", 4, "player-b")
    ]);

    expect(() =>
      engine.processEvent(
        state,
        event("RACERS_SHARE_SPACE", { racerIds: ["duelist", "other"] }),
        options(undefined, { suspendOnDecision: true })
      )
    ).toThrow(AbilityDecisionRequiredError);
  });

  it("does not offer the Duelist a duel when two other racers share a space", () => {
    const state = makeState([
      makeRacer("duelist", "duelist", 0),
      makeRacer("other", "nobody", 4, "player-b"),
      makeRacer("third", "nobody", 4, "player-c")
    ]);

    const result = engine.processEvent(
      state,
      event("RACERS_SHARE_SPACE", { racerIds: ["other", "third"] }),
      options(undefined, { suspendOnDecision: true })
    );

    expect(result.triggers.some((trigger) => trigger.abilityId === "duelist_duel")).toBe(
      false
    );
    expect(result.pendingActions).toHaveLength(0);
    expect(positionOf(result.state, "duelist")).toBe(0);
  });

  it("records resolved effects so the client can replay them", () => {
    const state = makeState([
      makeRacer("duelist", "duelist", 4),
      makeRacer("other", "nobody", 4, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACERS_SHARE_SPACE", { racerIds: ["duelist", "other"] }),
      options(undefined, { autoActivateOptional: true })
    );

    const log = result.state.currentRace?.effectLog ?? [];
    expect(
      log.some(
        (entry) =>
          entry.type === "RACER_MOVED" &&
          entry.data.sourceAbilityId === "duelist_duel"
      )
    ).toBe(true);
    expect(
      log.some(
        (entry) =>
          entry.type === "ABILITY_ACTIVATED" &&
          entry.data.abilityId === "duelist_duel"
      )
    ).toBe(true);
  });

  it("attributes a trip in the effect log to the ability that caused it", () => {
    const state = makeState([
      makeRacer("baba", "baba_yaga", 4),
      makeRacer("other", "nobody", 4, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACERS_SHARE_SPACE", { racerIds: ["baba", "other"] }),
      options(undefined, { autoActivateOptional: true })
    );

    const tripped = (result.state.currentRace?.effectLog ?? []).find(
      (entry) => entry.type === "RACER_TRIPPED"
    );
    expect(tripped?.data).toMatchObject({
      racerId: "other",
      sourceAbilityId: "baba_yaga_leg_it",
      sourceRacerId: "baba"
    });
  });

  it("turns a reroll into movement for the Dicemonger", () => {
    const state = makeState([
      makeRacer("dicemonger", "dicemonger", 3),
      makeRacer("roller", "nobody", 3, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("DIE_REROLLED", { rollerRacerId: "roller", roll: 2 }, "roller"),
      options()
    );

    expect(positionOf(result.state, "dicemonger")).toBe(4);
  });
});

describe("AbilityEngine stopping abilities", () => {
  it("eliminates the single racer sharing the Mouth's space", () => {
    const state = makeState([
      makeRacer("mouth", "mouth", 4),
      makeRacer("prey", "nobody", 4, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_STOPPED", {
        racerId: "mouth",
        position: 4,
        sharedWithRacerIds: ["prey"]
      }),
      options()
    );

    expect(racerOf(result.state, "prey")?.eliminated).toBe(true);
    expect(result.state.currentRace?.eliminationOrder).toContain("prey");
  });

  it("does not chomp when more than one racer shares the space", () => {
    const state = makeState([
      makeRacer("mouth", "mouth", 4),
      makeRacer("prey-a", "nobody", 4, "player-b"),
      makeRacer("prey-b", "nobody", 4, "player-c")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_STOPPED", {
        racerId: "mouth",
        position: 4,
        sharedWithRacerIds: ["prey-a", "prey-b"]
      }),
      options()
    );

    expect(racerOf(result.state, "prey-a")?.eliminated).toBe(false);
    expect(racerOf(result.state, "prey-b")?.eliminated).toBe(false);
  });

  it("moves the Romantic 2 whenever anyone stops with exactly one other racer", () => {
    const state = makeState([
      makeRacer("romantic", "romantic", 3),
      makeRacer("stopper", "nobody", 5, "player-b"),
      makeRacer("share", "nobody", 5, "player-c")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_STOPPED", {
        racerId: "stopper",
        position: 5,
        sharedWithRacerIds: ["share"]
      }),
      options()
    );

    expect(positionOf(result.state, "romantic")).toBe(5);
  });

  it("does not trigger the Romantic for a racer stopping alone", () => {
    const state = makeState([
      makeRacer("romantic", "romantic", 3),
      makeRacer("stopper", "nobody", 5, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_STOPPED", {
        racerId: "stopper",
        position: 5,
        sharedWithRacerIds: []
      }),
      options()
    );

    expect(positionOf(result.state, "romantic")).toBe(3);
  });
});

describe("AbilityEngine start-of-turn abilities", () => {
  it("awards the Lovable Loser 1 point when alone in last place", () => {
    const state = makeState([
      makeRacer("loser", "lovable_loser", 1),
      makeRacer("leader", "nobody", 6, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_TURN_STARTED", { racerId: "loser" }, "loser"),
      options()
    );

    expect(result.state.players[0]?.score).toBe(1);
  });

  it("does not award the Lovable Loser when tied for last place", () => {
    const state = makeState([
      makeRacer("loser", "lovable_loser", 1),
      makeRacer("other", "nobody", 1, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_TURN_STARTED", { racerId: "loser" }, "loser"),
      options()
    );

    expect(result.state.players[0]?.score).toBe(0);
  });

  it("skips the Hare's main move when alone in the lead", () => {
    const state = makeState([
      makeRacer("hare", "hare", 6),
      makeRacer("other", "nobody", 2, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_TURN_STARTED", { racerId: "hare" }, "hare"),
      options()
    );

    expect(result.state.currentRace?.turnStage).toBe("TURN_COMPLETE");
  });

  it("does not skip the Hare's move when tied in the lead", () => {
    const state = makeState([
      makeRacer("hare", "hare", 6),
      makeRacer("other", "nobody", 6, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_TURN_STARTED", { racerId: "hare" }, "hare"),
      options()
    );

    expect(result.state.currentRace?.turnStage).not.toBe("TURN_COMPLETE");
  });

  it("moves all last-place racers 2 and the Cheerleader 1", () => {
    const state = makeState([
      makeRacer("cheer", "cheerleader", 4),
      makeRacer("last-a", "nobody", 1, "player-b"),
      makeRacer("last-b", "nobody", 1, "player-c")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_TURN_STARTED", { racerId: "cheer" }, "cheer"),
      options(undefined, { autoActivateOptional: true })
    );

    expect(positionOf(result.state, "last-a")).toBe(3);
    expect(positionOf(result.state, "last-b")).toBe(3);
    expect(positionOf(result.state, "cheer")).toBe(5);
  });

  it("warps a chosen racer to the Hypnotist", () => {
    const state = makeState([
      makeRacer("hypno", "hypnotist", 5),
      makeRacer("other", "nobody", 2, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_TURN_STARTED", { racerId: "hypno" }, "hypno"),
      options(undefined, {
        decide: () => ({ activate: true, parameters: { targetRacerId: "other" } })
      })
    );

    expect(positionOf(result.state, "other")).toBe(5);
  });

  it("pulls every other racer 1 space toward the Party Animal", () => {
    const state = makeState([
      makeRacer("party", "party_animal", 4),
      makeRacer("ahead", "nobody", 6, "player-b"),
      makeRacer("behind", "nobody", 2, "player-c")
    ]);

    const result = engine.processEvent(
      state,
      event("RACER_TURN_STARTED", { racerId: "party" }, "party"),
      options()
    );

    expect(positionOf(result.state, "ahead")).toBe(5);
    expect(positionOf(result.state, "behind")).toBe(3);
    expect(positionOf(result.state, "party")).toBe(4);
  });

  it("moves the Heckler 2 when a racer ends their turn within 1 space", () => {
    const state = makeState([
      makeRacer("heckler", "heckler", 3),
      makeRacer("mover", "nobody", 5, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event(
        "RACER_TURN_ENDED",
        { racerId: "mover", startPosition: 5, endPosition: 5 },
        "mover"
      ),
      options()
    );

    expect(positionOf(result.state, "heckler")).toBe(5);
  });
});

describe("AbilityEngine main move modifiers", () => {
  it("gives Gunk's -1 to another racer but not to Gunk", () => {
    const state = makeState([
      makeRacer("gunk", "gunk", 3),
      makeRacer("other", "nobody", 4, "player-b")
    ]);

    expect(engine.getMainMoveModifier(state, "other", options())).toBe(-1);
    expect(engine.getMainMoveModifier(state, "gunk", options())).toBe(0);
  });

  it("gives the Hare +2 to its own main move", () => {
    const state = makeState([makeRacer("hare", "hare", 3)]);
    expect(engine.getMainMoveModifier(state, "hare", options())).toBe(2);
  });

  it("gives Coach's +1 to everyone sharing Coach's space", () => {
    const state = makeState([
      makeRacer("coach", "coach", 4),
      makeRacer("shared", "nobody", 4, "player-b"),
      makeRacer("elsewhere", "nobody", 3, "player-c")
    ]);

    expect(engine.getMainMoveModifier(state, "coach", options())).toBe(1);
    expect(engine.getMainMoveModifier(state, "shared", options())).toBe(1);
    expect(engine.getMainMoveModifier(state, "elsewhere", options())).toBe(0);
  });

  it("applies stored modifiers on top of passive abilities", () => {
    const state = makeState([
      makeRacer("hare", "hare", 3, "player-a", {
        temporaryModifiers: [
          {
            id: "test-mod",
            sourceAbilityId: "test",
            operation: "ADD",
            value: 3,
            appliesTo: "MAIN_MOVE",
            expiresAt: "END_OF_TURN"
          }
        ]
      })
    ]);

    expect(engine.getMainMoveModifier(state, "hare", options())).toBe(5);
  });
});

describe("AbilityEngine reactive opportunities", () => {
  it("moves the Scoocher 1 whenever another racer's ability activates", () => {
    const state = makeState([
      makeRacer("scoocher", "scoocher", 2),
      makeRacer("other", "nobody", 4, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event(
        "ABILITY_ACTIVATED",
        { abilityId: "some_ability", ownerRacerId: "other", activations: 1 },
        "other"
      ),
      options()
    );

    expect(positionOf(result.state, "scoocher")).toBe(3);
  });

  it("moves the Scoocher 1 for a Lackey activation", () => {
    const state = makeState([
      makeRacer("scoocher", "scoocher", 2),
      makeRacer("lackey", "lackey", 2),
      makeRacer("roller", "nobody", 2, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "roller", roll: 6 }, "roller"),
      options()
    );

    expect(positionOf(result.state, "scoocher")).toBe(3);
    expect(positionOf(result.state, "lackey")).toBe(4);
  });

  it("moves the Suckerfish to the mover's new space", () => {
    const state = makeState([
      makeRacer("fish", "suckerfish", 3),
      makeRacer("mover", "nobody", 3, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event(
        "RACER_MOVED",
        { racerId: "mover", fromPosition: 3, toPosition: 6 },
        "mover"
      ),
      options(undefined, { autoActivateOptional: true })
    );

    expect(positionOf(result.state, "fish")).toBe(6);
  });

  it("does not offer Suckerfish off the mover's starting space", () => {
    const state = makeState([
      makeRacer("fish", "suckerfish", 2),
      makeRacer("mover", "nobody", 3, "player-b")
    ]);

    const result = engine.processEvent(
      state,
      event(
        "RACER_MOVED",
        { racerId: "mover", fromPosition: 3, toPosition: 6 },
        "mover"
      ),
      options(undefined, { suspendOnDecision: true })
    );

    expect(result.pendingActions).toHaveLength(0);
    expect(positionOf(result.state, "fish")).toBe(2);
  });
});

describe("AbilityEngine copycat and genius", () => {
  it("copies the current leader's passive modifiers", () => {
    const state = makeState([
      makeRacer("copycat", "copycat", 2),
      makeRacer("leader", "hare", 6, "player-b")
    ]);

    expect(engine.getMainMoveModifier(state, "copycat", options())).toBe(2);
  });

  it("copies Huge Baby's displacement when Copycat shares a space", () => {
    const state = makeState([
      makeRacer("copycat", "copycat", 5),
      makeRacer("leader", "huge_baby", 6, "player-b"),
      makeRacer("other", "nobody", 5, "player-c")
    ]);

    const result = engine.processEvent(
      state,
      event("RACERS_SHARE_SPACE", { racerIds: ["copycat", "other"] }),
      options()
    );

    expect(positionOf(result.state, "other")).toBe(4);
  });

  it("does not copy anything while the lead is tied without a choice", () => {
    const state = makeState([
      makeRacer("copycat", "copycat", 2),
      makeRacer("hare-a", "hare", 6, "player-b"),
      makeRacer("hare-b", "hare", 6, "player-c")
    ]);

    expect(engine.getMainMoveModifier(state, "copycat", options())).toBe(0);
  });

  it("copies the chosen racer when the lead is tied", () => {
    const state = makeState([
      makeRacer("copycat", "copycat", 2, "player-a", {
        temporaryData: { copycatLeaderInstanceId: "hare-b" }
      }),
      makeRacer("hare-a", "hare", 6, "player-b"),
      makeRacer("hare-b", "hare", 6, "player-c")
    ]);

    expect(engine.getMainMoveModifier(state, "copycat", options())).toBe(2);
  });

  it("stores a Genius prediction and grants an extra turn when it is right", () => {
    const state = makeState([makeRacer("genius", "genius", 2)]);

    const predicted = engine.processEvent(
      state,
      event("BEFORE_MAIN_MOVE", { racerId: "genius" }, "genius"),
      options(undefined, {
        decide: () => ({ activate: true, parameters: { prediction: 3 } })
      })
    );
    expect(
      racerOf(predicted.state, "genius")?.temporaryData.geniusPrediction
    ).toBe(3);

    const checked = engine.processEvent(
      predicted.state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "genius", roll: 3 }, "genius"),
      options()
    );
    expect(checked.state.currentRace?.extraTurnPlayerId).toBe("player-a");
    expect(
      racerOf(checked.state, "genius")?.temporaryData.geniusPrediction
    ).toBeNull();
  });

  it("does not grant an extra turn for a wrong Genius prediction", () => {
    const state = makeState([
      makeRacer("genius", "genius", 2, "player-a", {
        temporaryData: { geniusPrediction: 4 }
      })
    ]);

    const checked = engine.processEvent(
      state,
      event("MAIN_MOVE_ROLLED", { rollerRacerId: "genius", roll: 2 }, "genius"),
      options()
    );

    expect(checked.state.currentRace?.extraTurnPlayerId).toBeUndefined();
  });
});

describe("AbilityEngine before-race copying", () => {
  it("gives the Egg the chosen racer's powers", () => {
    const state = makeState([makeRacer("egg", "egg", 0)]);

    const result = engine.processEvent(
      state,
      event("BEFORE_RACE", { racerId: "egg" }, "egg"),
      options(undefined, {
        decide: () => ({
          activate: true,
          parameters: { chosenRacerId: "hare" }
        })
      })
    );

    expect(racerOf(result.state, "egg")?.activeAbilities).toContain(
      "hare_hubris"
    );
    expect(racerOf(result.state, "egg")?.temporaryData.eggChosenRacerId).toBe(
      "hare"
    );
  });

  it("gives the Twin a previous winner's powers", () => {
    const state = makeState([makeRacer("twin", "twin", 0)]);

    const result = engine.processEvent(
      state,
      event("BEFORE_RACE", { racerId: "twin" }, "twin"),
      options(undefined, {
        decide: () => ({
          activate: true,
          parameters: { chosenRacerId: "gunk" }
        })
      })
    );

    expect(racerOf(result.state, "twin")?.activeAbilities).toContain(
      "gunk_goop_em"
    );
    expect(racerOf(result.state, "twin")?.temporaryData.twinChosenRacerId).toBe(
      "gunk"
    );
  });
});

describe("AbilityEngine Mastermind", () => {
  it("ends the race and finishes second when the first-turn prediction wins", () => {
    const winner = makeRacer("winner", "nobody", 10, "player-b", {
      finished: true,
      finishPosition: 1
    });
    const state = makeState([makeRacer("mm", "mastermind", 3), winner]);
    const race = state.currentRace!;
    const withPlacement: GameState = {
      ...state,
      currentRace: {
        ...race,
        placements: [
          {
            racerInstanceId: "winner",
            playerId: "player-b",
            position: 1,
            pointsAwarded: 5
          }
        ],
        turnsTakenByPlayerId: {
          "player-a": 0,
          "player-b": 0,
          "player-c": 0
        }
      }
    };

    const predicted = engine.processEvent(
      withPlacement,
      event("RACER_TURN_STARTED", { racerId: "mm" }, "mm"),
      options(undefined, {
        decide: () => ({
          activate: true,
          parameters: { prediction: "winner" }
        })
      })
    );
    expect(racerOf(predicted.state, "mm")?.temporaryData.mastermindPrediction).toBe(
      "winner"
    );

    const ended = engine.processEvent(
      predicted.state,
      event("RACER_FINISHED", { racerId: "winner" }, "winner"),
      options()
    );

    expect(ended.state.phase).toBe("RACE_COMPLETE");
    expect(ended.state.currentRace?.placements).toHaveLength(2);
    expect(ended.state.currentRace?.placements[1]?.racerInstanceId).toBe("mm");
  });

  it("does not predict after the Mastermind's first turn", () => {
    const state = makeState([makeRacer("mm", "mastermind", 3)]);
    const withHistory: GameState = {
      ...state,
      currentRace: {
        ...state.currentRace!,
        turnsTakenByPlayerId: {
          "player-a": 1,
          "player-b": 0,
          "player-c": 0
        }
      }
    };

    const result = engine.processEvent(
      withHistory,
      event("RACER_TURN_STARTED", { racerId: "mm" }, "mm"),
      options(undefined, {
        decide: () => ({
          activate: true,
          parameters: { prediction: "mm" }
        })
      })
    );

    expect(
      racerOf(result.state, "mm")?.temporaryData.mastermindPrediction
    ).toBeUndefined();
  });

  it("does not offer a Mastermind prediction after its first turn", () => {
    const state = makeState([makeRacer("mm", "mastermind", 3)]);
    const withHistory: GameState = {
      ...state,
      currentRace: {
        ...state.currentRace!,
        turnsTakenByPlayerId: {
          "player-a": 1,
          "player-b": 0,
          "player-c": 0
        }
      }
    };

    const result = engine.processEvent(
      withHistory,
      event("RACER_TURN_STARTED", { racerId: "mm" }, "mm"),
      options(undefined, { suspendOnDecision: true })
    );

    expect(result.pendingActions).toHaveLength(0);
  });
});

describe("AbilityEngine finish requirements", () => {
  it("requires an exact finish while another player's Stickler is in the race", () => {
    const state = makeState([
      makeRacer("mover", "nobody", 8),
      makeRacer("stickler", "stickler", 2, "player-b")
    ]);

    expect(engine.getFinishRequirement(state, "mover")).toBe("EXACT");
  });

  it("does not require an exact finish for the Stickler's own racer", () => {
    const state = makeState([
      makeRacer("mover", "nobody", 8),
      makeRacer("stickler", "stickler", 2)
    ]);

    expect(engine.getFinishRequirement(state, "mover")).toBe("NORMAL");
  });
});
