import { describe, expect, it } from "vitest";
import type { BoardCounter, GameState, TwistState } from "@magical-athlete/shared";
import {
  RACER_IDS,
  TRACKS,
  type TrackDefinition,
  type TwistCardId
} from "@magical-athlete/game-data";
import {
  createRace,
  endTurn,
  moveActiveRacer,
  resolveTurnEndTwist,
  rollMainMove,
  SeededRandomSource
} from "@magical-athlete/game-engine";
import { makeTestGame, prepareRace } from "../helpers/game-state";

const track = makeTwistTrack(20);

function makeTwistTrack(finishPosition: number): TrackDefinition {
  return {
    id: "twisty_twirl",
    name: "Twisty Twirl",
    spaces: Array.from({ length: finishPosition + 1 }, (_, index) => ({
      index,
      type:
        index === 0
          ? ("START" as const)
          : index === finishPosition
            ? ("FINISH" as const)
            : ("NORMAL" as const)
    })),
    corners: [15],
    firstCorner: 12,
    finishPosition,
    twistBoundary: 13,
    layout: {
      coordinateSystem: "SVG_VIEWBOX",
      viewBox: "0 0 100 100",
      spaceCoordinates: []
    },
    verificationStatus: "VERIFIED",
    enabled: true,
    sourceNotes: []
  };
}

interface RacingOptions {
  twist?: Partial<TwistState>;
  boardCounters?: BoardCounter[];
  lastRoll?: number;
}

function makeRacingState(
  deck: TwistCardId[],
  positions: Record<string, number>,
  options: RacingOptions = {}
): GameState {
  const initial = makeTestGame({
    racersByPlayer: {
      "player-a": ["a1"],
      "player-b": ["b1"],
      "player-c": ["c1"]
    }
  });
  const prepared = prepareRace(initial, 1, "player-a", {
    "player-a": ["a1"],
    "player-b": ["b1"],
    "player-c": ["c1"]
  });
  const racers = prepared.currentRace!.racers.map((racer) => ({
    ...racer,
    position: positions[racer.ownerId] ?? 0
  }));
  const active = racers.find((racer) => racer.ownerId === "player-a")!;

  return {
    ...prepared,
    currentRace: {
      ...prepared.currentRace!,
      racers,
      ...(options.boardCounters === undefined
        ? {}
        : { boardCounters: options.boardCounters }),
      twist: {
        drawn: false,
        deck: [...deck],
        activeCards: [],
        ...options.twist
      },
      turnStage: "AWAITING_MOVE",
      activeRacerInstanceId: active.instanceId,
      lastRoll: options.lastRoll ?? 2,
      turnStartPosition: positions["player-a"] ?? 0
    }
  };
}

function racerFor(state: GameState, ownerId: string) {
  return state.currentRace!.racers.find((racer) => racer.ownerId === ownerId)!;
}

describe("Twisty Twirl twist deck", () => {
  it("draws exactly one twist when a racer passes space 13", () => {
    const state = makeRacingState(
      ["mirror_world_confirmed"],
      { "player-a": 12, "player-b": 4, "player-c": 2 }
    );

    const result = moveActiveRacer(state, track);
    const twist = result.state.currentRace!.twist!;

    expect(twist.drawn).toBe(true);
    expect(twist.activeCards).toEqual(["mirror_world_confirmed"]);
    expect(twist.deck).toHaveLength(0);
    // Mirror World warps every unfinished runner to space 1.
    for (const racer of result.state.currentRace!.racers) {
      expect(racer.position).toBe(1);
    }
    expect(twist.mainMoveBonus).toBe(3);
  });

  it("does not draw when a racer merely stops on space 13", () => {
    const state = makeRacingState(
      ["mirror_world_confirmed"],
      { "player-a": 12, "player-b": 4, "player-c": 2 },
      { lastRoll: 1 }
    );

    const result = moveActiveRacer(state, track);

    expect(result.state.currentRace!.twist?.drawn).toBe(false);
    expect(racerFor(result.state, "player-a").position).toBe(13);
  });

  it("never draws a twist on Whirly World", () => {
    const whirlTrack = TRACKS.whirly_world;
    const state = makeRacingState(
      ["mirror_world_confirmed"],
      { "player-a": 12, "player-b": 4, "player-c": 2 }
    );

    const result = moveActiveRacer(state, whirlTrack);

    expect(result.state.currentRace!.twist!.drawn).toBe(false);
    expect(result.state.currentRace!.twist!.activeCards).toEqual([]);
    expect(result.state.currentRace!.twist!.deck).toHaveLength(1);
  });

  it("never draws a second twist in the same race", () => {
    const first = moveActiveRacer(
      makeRacingState(
        ["mirror_world_confirmed", "scrying_pool_hazard"],
        { "player-a": 12, "player-b": 4, "player-c": 2 }
      ),
      track
    );
    const activeCards = [...first.state.currentRace!.twist!.activeCards];

    const playerB = racerFor(first.state, "player-b");
    const second = moveActiveRacer(
      {
        ...first.state,
        currentTurnPlayerId: "player-b",
        currentRace: {
          ...first.state.currentRace!,
          racers: first.state.currentRace!.racers.map((racer) =>
            racer.ownerId === "player-b"
              ? { ...racer, position: 12 }
              : racer
          ),
          activeRacerInstanceId: playerB.instanceId,
          turnStage: "AWAITING_MOVE",
          lastRoll: 2,
          turnStartPosition: 12
        }
      },
      track
    );

    expect(second.state.currentRace!.twist!.activeCards).toEqual(activeCards);
    expect(second.state.currentRace!.twist!.deck).toHaveLength(1);
  });

  it("applies The Fans Demand Chaos by drawing two more cards", () => {
    const result = moveActiveRacer(
      makeRacingState(
        [
          "the_fans_demand_chaos",
          "mirror_world_confirmed",
          "scrying_pool_hazard"
        ],
        { "player-a": 12, "player-b": 4, "player-c": 2 }
      ),
      track
    );
    const twist = result.state.currentRace!.twist!;

    expect(twist.activeCards).toEqual([
      "the_fans_demand_chaos",
      "mirror_world_confirmed",
      "scrying_pool_hazard"
    ]);
    expect(twist.mainMoveBonus).toBe(3);
    expect(twist.scryingPool).toBe(true);
  });

  it("mirrors positions for Conveyor Belt Reversed", () => {
    const result = moveActiveRacer(
      makeRacingState(
        ["conveyor_belt_reversed"],
        { "player-a": 12, "player-b": 4, "player-c": 2 }
      ),
      track
    );

    // The track finishes at 20, so the trigger racer at 14 mirrors to 6.
    expect(result.state.currentRace!.twist!.reversed).toBe(true);
    expect(racerFor(result.state, "player-a").position).toBe(6);
    expect(racerFor(result.state, "player-b").position).toBe(16);
    expect(racerFor(result.state, "player-c").position).toBe(18);
  });

  it("fixes every player's Main Move for Cease of Randomness", () => {
    const triggered = moveActiveRacer(
      makeRacingState(
        ["cease_of_randomness"],
        { "player-a": 12, "player-b": 4, "player-c": 2 }
      ),
      track
    );
    const fixedRolls = triggered.state.currentRace!.twist!.fixedRolls!;
    expect(Object.keys(fixedRolls)).toHaveLength(3);
    for (const value of Object.values(fixedRolls)) {
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(6);
    }

    const nextTurn = {
      ...triggered.state,
      currentTurnPlayerId: "player-b",
      currentRace: {
        ...triggered.state.currentRace!,
        turnStage: "AWAITING_ROLL" as const,
        activeRacerInstanceId: null,
        lastRoll: null
      }
    };
    const rolled = rollMainMove(
      nextTurn,
      new SeededRandomSource("should-not-be-used")
    );

    expect(rolled.roll?.result).toBe(fixedRolls["player-b"]);
  });

  it("pushes a runner back 5 from the two spaces before the finish", () => {
    const result = moveActiveRacer(
      makeRacingState(
        [],
        { "player-a": 17, "player-b": 4, "player-c": 2 },
        {
          lastRoll: 1,
          twist: {
            drawn: true,
            activeCards: ["finish_line_infestation"]
          }
        }
      ),
      track
    );

    expect(racerFor(result.state, "player-a").position).toBe(13);
    expect(
      result.movements.some(
        (movement) =>
          movement.fromPosition === 18 &&
          movement.toPosition === 13 &&
          movement.movementType === "WARP"
      )
    ).toBe(true);
  });

  it("collects a Leaking Pinata chip by stopping on it", () => {
    const result = moveActiveRacer(
      makeRacingState(
        [],
        { "player-a": 13, "player-b": 4, "player-c": 2 },
        {
          twist: {
            drawn: true,
            activeCards: ["the_leaking_pinata"],
            pinata: true
          },
          boardCounters: [
            { id: "chip-15", kind: "pinata_chip", position: 15 }
          ]
        }
      ),
      track
    );

    const player = result.state.players.find(
      (candidate) => candidate.id === "player-a"
    )!;
    expect(player.score).toBe(1);
    expect(
      result.state.currentRace!.boardCounters?.some(
        (counter) => counter.id === "chip-15"
      )
    ).toBe(false);
  });

  it("moves the Devourer and eliminates runners it passes", () => {
    const state = makeRacingState([], { "player-a": 0, "player-b": 3, "player-c": 6 }, {
      lastRoll: 1,
      twist: {
        drawn: true,
        activeCards: ["bio_hazard_containment_breach"],
        devourerPosition: 0
      }
    });

    const next = resolveTurnEndTwist(state, new SeededRandomSource("devourer"));
    const devourer = next.currentRace!.twist!.devourerPosition!;

    expect(devourer).toBeGreaterThanOrEqual(1);
    for (const racer of next.currentRace!.racers) {
      if (racer.position > 0 && racer.position <= devourer) {
        expect(racer.eliminated).toBe(true);
      }
    }
  });

  it("queues skipped turns for Chaos Wand For All", () => {
    const state = makeRacingState([], { "player-a": 4, "player-b": 3, "player-c": 2 }, {
      twist: {
        drawn: true,
        activeCards: ["chaos_wand_for_all"],
        chaosWand: true,
        skippedTurns: 0
      }
    });

    const next = resolveTurnEndTwist(state, new SeededRandomSource("chaos"));

    expect(next.currentRace!.twist!.skippedTurns).toBeGreaterThanOrEqual(1);
  });

  it("skips the queued number of player turns", () => {
    const state = makeRacingState([], { "player-a": 4, "player-b": 3, "player-c": 2 }, {
      twist: {
        drawn: true,
        activeCards: [],
        skippedTurns: 1
      }
    });

    const next = endTurn({
      ...state,
      currentRace: {
        ...state.currentRace!,
        turnStage: "TURN_COMPLETE",
        activatedRacerIds: [racerFor(state, "player-a").instanceId]
      }
    });

    // player-a finishes: player-b is skipped, so player-c acts next.
    expect(next.currentTurnPlayerId).toBe("player-c");
    expect(next.currentRace!.twist!.skippedTurns).toBe(0);
  });

  it("eliminates a runner whose Main Move is 6 or more", () => {
    const result = moveActiveRacer(
      makeRacingState([], { "player-a": 5, "player-b": 3, "player-c": 2 }, {
        lastRoll: 6,
        twist: {
          drawn: true,
          activeCards: ["scrying_pool_hazard"],
          scryingPool: true
        }
      }),
      track
    );

    const racer = racerFor(result.state, "player-a");
    expect(racer.eliminated).toBe(true);
    expect(racer.position).toBe(5);
    expect(result.state.currentRace!.turnStage).toBe("TURN_COMPLETE");
    expect(result.state.currentRace!.eliminationOrder).toContain(
      racer.instanceId
    );
    expect(
      result.state.currentRace!.effectLog?.some(
        (entry) =>
          entry.type === "RACER_ELIMINATED" &&
          entry.data.twistCard === "scrying_pool_hazard"
      )
    ).toBe(true);
  });

  it("mirrors to the space after Start when the race is reversed", () => {
    const result = moveActiveRacer(
      makeRacingState(
        ["mirror_world_confirmed"],
        { "player-a": 14, "player-b": 6, "player-c": 2 },
        { lastRoll: 1, twist: { reversed: true } }
      ),
      track
    );

    // The reversed race starts at 20, so the space after Start is 19.
    for (const racer of result.state.currentRace!.racers) {
      if (!racer.finished && !racer.eliminated) {
        expect(racer.position).toBe(19);
      }
    }
    expect(result.state.currentRace!.twist!.mainMoveBonus).toBe(3);
  });

  it("places Leaking Pinata chips toward the finish when reversed", () => {
    const result = moveActiveRacer(
      makeRacingState(
        ["the_leaking_pinata"],
        { "player-a": 14, "player-b": 2, "player-c": 3 },
        { lastRoll: 1, twist: { reversed: true } }
      ),
      track
    );

    const chips =
      result.state.currentRace!.boardCounters?.filter(
        (counter) => counter.kind === "pinata_chip"
      ) ?? [];
    expect(chips.length).toBeGreaterThan(0);
    for (const chip of chips) {
      expect(chip.position).toBeLessThan(12);
      expect(chip.position).toBeGreaterThan(0);
    }
  });

  it("removes the Time Imp victim and queues it for the next race", () => {
    const result = moveActiveRacer(
      makeRacingState(
        ["time_imp_trample"],
        { "player-a": 12, "player-b": 4, "player-c": 2 }
      ),
      track
    );

    expect(racerFor(result.state, "player-a").eliminated).toBe(true);
    expect(result.state.currentRace!.twist!.nextRaceJoiners).toEqual([
      { ownerId: "player-a", racerId: "a1", position: 14 }
    ]);

    const nextRace = createRace(
      { ...result.state, phase: "NEXT_RACE" },
      2,
      "player-a"
    );
    expect(
      nextRace.currentRace!.racers.some(
        (racer) =>
          racer.ownerId === "player-a" &&
          racer.racerId === "a1" &&
          racer.position === 14
      )
    ).toBe(true);
  });

  it("moves the last-place runner 7 for Feast on the Ground", () => {
    const result = moveActiveRacer(
      makeRacingState(
        ["feast_on_the_ground"],
        { "player-a": 12, "player-b": 8, "player-c": 3 }
      ),
      track
    );

    expect(racerFor(result.state, "player-c").position).toBe(10);
  });

  it("runs the Season Finale Showdown to a winner", () => {
    const result = moveActiveRacer(
      makeRacingState(
        ["season_finale_showdown"],
        { "player-a": 12, "player-b": 10, "player-c": 5 }
      ),
      track
    );

    expect(result.state.phase).toBe("RACE_COMPLETE");
    expect(result.state.currentRace!.placements).toHaveLength(2);
    expect(result.state.currentRace!.placements[0]!.position).toBe(1);
    expect(result.state.currentRace!.twist!.showdownResolved).toBe(true);
  });

  it("races toward space 0 after Conveyor Belt Reversed", () => {
    const triggered = moveActiveRacer(
      makeRacingState(
        ["conveyor_belt_reversed"],
        { "player-a": 12, "player-b": 4, "player-c": 2 }
      ),
      track
    );
    const state = triggered.state;
    const playerB = racerFor(state, "player-b");

    // The track finishes at 20, so the mirrored runner at 16 needs 16 to win.
    expect(playerB.position).toBe(16);
    const next = moveActiveRacer(
      {
        ...state,
        currentTurnPlayerId: "player-b",
        currentRace: {
          ...state.currentRace!,
          turnStage: "AWAITING_MOVE",
          activeRacerInstanceId: playerB.instanceId,
          lastRoll: 16,
          turnStartPosition: 16
        }
      },
      track
    );

    const finished = racerFor(next.state, "player-b");
    expect(finished.position).toBe(0);
    expect(finished.finished).toBe(true);
  });

  it("does not count a Time Imp extra runner against the race quota", () => {
    const result = moveActiveRacer(
      makeRacingState(
        ["time_imp_trample"],
        { "player-a": 12, "player-b": 4, "player-c": 2 }
      ),
      track
    );
    const nextRace = createRace(
      { ...result.state, phase: "NEXT_RACE" },
      2,
      "player-a"
    );
    const race = nextRace.currentRace!;
    const extra = race.racers.find(
      (racer) => racer.ownerId === "player-a"
    )!;

    expect(extra.temporaryData.timeImpExtra).toBe(true);
    // The extra runner is present but the player still has an empty quota.
    expect(
      race.racers.filter((racer) => racer.ownerId === "player-a")
    ).toHaveLength(1);
    expect(
      race.racers.filter(
        (racer) =>
          racer.ownerId === "player-a" &&
          racer.temporaryData.timeImpExtra !== true
      )
    ).toHaveLength(0);
  });

  it("swaps every on-track runner for The Swap Meet", () => {
    const state = makeRacingState(
      ["the_swap_meet"],
      { "player-a": 12, "player-b": 8, "player-c": 3 }
    );
    const before = new Map(
      state.currentRace!.racers.map((racer) => [
        racer.ownerId,
        racer.racerId
      ])
    );

    const result = moveActiveRacer(state, track);

    expect(result.state.currentRace!.twist!.swapMeetResolved).toBe(true);
    for (const racer of result.state.currentRace!.racers) {
      if (racer.finished || racer.eliminated) continue;
      const oldRacerId = before.get(racer.ownerId)!;
      expect(racer.racerId).not.toBe(oldRacerId);
      expect(RACER_IDS).toContain(racer.racerId as (typeof RACER_IDS)[number]);

      const player = result.state.players.find(
        (candidate) => candidate.id === racer.ownerId
      )!;
      expect(player.racers).toContain(racer.racerId);
      expect(player.usedRacerIds).not.toContain(oldRacerId);
    }
  });
});
