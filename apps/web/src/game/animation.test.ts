import { describe, expect, it } from "vitest";
import type { EffectLogEntry, MovementEvent } from "@magical-athlete/shared";
import {
  arrivalAlert,
  lastEffectSequence,
  movementAlert
} from "./animation";

function movement(overrides: Partial<MovementEvent> = {}): MovementEvent {
  return {
    id: "movement-1",
    racerInstanceId: "duelist",
    fromPosition: 2,
    toPosition: 5,
    movementType: "MAIN_MOVE",
    countsAsMove: true,
    countsForPassing: true,
    triggersOnStop: true,
    resolutionChainId: "chain",
    ...overrides
  };
}

const racer = {
  instanceId: "duelist",
  racerId: "duelist",
  ownerId: "player-a"
};

function logEntry(
  sequence: number,
  type: string,
  data: Record<string, unknown>
): EffectLogEntry {
  return { sequence, type, data };
}

const noChange = {
  finished: false,
  previouslyFinished: false,
  tripped: false,
  previouslyTripped: false,
  eliminated: false,
  previouslyEliminated: false,
  ownerName: "Player 1",
  gainedChip: false,
  effectLog: [] as EffectLogEntry[]
};

describe("lastEffectSequence", () => {
  it("returns zero for an empty log", () => {
    expect(lastEffectSequence(undefined)).toBe(0);
    expect(lastEffectSequence([])).toBe(0);
  });

  it("returns the newest sequence", () => {
    expect(
      lastEffectSequence([logEntry(3, "A", {}), logEntry(9, "B", {})])
    ).toBe(9);
  });
});

describe("movementAlert", () => {
  it("stays quiet for a normal main move", () => {
    expect(movementAlert(movement(), racer)).toBeNull();
  });

  it("announces an arrow chain", () => {
    const alert = movementAlert(
      movement({ movementType: "TRACK_MOVE", fromPosition: 7, toPosition: 10 }),
      racer
    );
    expect(alert).toMatchObject({ tone: "arrow", title: "Arrow" });
    expect(alert?.detail).toContain("space 7 to 10");
  });

  it("names the ability driving a power move", () => {
    const alert = movementAlert(
      movement({
        movementType: "POWER_MOVE",
        sourceAbilityId: "duelist_duel"
      }),
      racer
    );
    expect(alert).toMatchObject({ tone: "ability", title: "Duel!" });
    expect(alert?.detail).toContain("Duelist");
  });
});

describe("arrivalAlert", () => {
  it("announces a rock trip", () => {
    const alert = arrivalAlert({
      ...noChange,
      racer,
      position: 5,
      space: { type: "ROCK" },
      tripped: true,
      previouslyTripped: false,
      effectLog: [logEntry(4, "RACER_TRIPPED", { racerId: "duelist" })]
    });
    expect(alert).toMatchObject({ tone: "rock", title: "Rock" });
  });

  it("names the racer and ability behind a trip", () => {
    const alert = arrivalAlert({
      ...noChange,
      racer: { instanceId: "other", racerId: "banana", ownerId: "player-b" },
      position: 4,
      space: { type: "NORMAL" },
      tripped: true,
      previouslyTripped: false,
      effectLog: [
        logEntry(8, "RACER_TRIPPED", {
          racerId: "other",
          sourceAbilityId: "baba_yaga_leg_it",
          sourceRacerId: "baba"
        })
      ],
      racerNameForInstance: (instanceId) =>
        instanceId === "baba" ? "Baba Yaga" : undefined
    });
    expect(alert).toMatchObject({ tone: "ability", title: "Leg It" });
    expect(alert?.detail).toContain("Baba Yaga's Leg It trips Banana");
  });

  it("names the ability behind a self-inflicted trip", () => {
    const alert = arrivalAlert({
      ...noChange,
      racer: {
        instanceId: "rocket",
        racerId: "rocket_scientist",
        ownerId: "player-a"
      },
      position: 8,
      space: { type: "NORMAL" },
      tripped: true,
      previouslyTripped: false,
      effectLog: [
        logEntry(12, "ABILITY_ACTIVATED", {
          abilityId: "rocket_scientist_kablooey",
          ownerRacerId: "rocket"
        })
      ]
    });
    expect(alert).toMatchObject({ tone: "ability", title: "Kablooey" });
  });

  it("announces a star chip", () => {
    const alert = arrivalAlert({
      ...noChange,
      racer,
      position: 1,
      space: { type: "STAR" },
      gainedChip: true
    });
    expect(alert).toMatchObject({ tone: "star", title: "Star" });
    expect(alert?.detail).toContain("Player 1");
  });

  it("announces a finish", () => {
    const alert = arrivalAlert({
      ...noChange,
      racer,
      position: 30,
      space: { type: "FINISH" },
      finished: true,
      previouslyFinished: false
    });
    expect(alert).toMatchObject({ tone: "finish", title: "Finish" });
  });

  it("stays quiet when nothing changed", () => {
    expect(
      arrivalAlert({
        ...noChange,
        racer,
        position: 4,
        space: { type: "NORMAL" }
      })
    ).toBeNull();
  });
});