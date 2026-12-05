import { describe, expect, it } from "vitest";
import {
  createRace,
  getDraftOrder,
  SeededRandomSource,
  selectDraftRacer,
  startDraft,
} from "@magical-athlete/game-engine";
import type { GameState } from "@magical-athlete/shared";
import { makeTestGame } from "../helpers/game-state";

function lobby(
  mode: "STANDARD" | "TWO_PLAYER" | "THREE_PLAYER_DOUBLE",
): GameState {
  return { ...makeTestGame({ mode }), phase: "LOBBY_READY" };
}

function customLobby(
  mode: "STANDARD" | "TWO_PLAYER" | "THREE_PLAYER_DOUBLE",
): GameState {
  const base = lobby(mode);
  return {
    ...base,
    settings: { ...base.settings, customRacersEnabled: true },
  };
}

function draftPool(state: GameState): string[] {
  return [
    ...(state.draft?.revealedRacerIds ?? []),
    ...(state.draft?.remainingRacerIds ?? []),
  ];
}

function draftAll(state: GameState): GameState {
  let next = state;
  let guard = 0;
  while (next.draft && !next.draft.complete) {
    const draft = next.draft;
    const playerId = draft.draftOrder[draft.currentPickIndex]!;
    const racerId = draft.revealedRacerIds[0]!;
    next = selectDraftRacer(next, playerId, racerId);
    guard += 1;
    if (guard > 100) throw new Error("Draft guard exceeded");
  }
  return next;
}

describe("draft engine", () => {
  it("runs two standard snake drafts rotating the starting player", () => {
    const random = new SeededRandomSource("standard-draft");
    const started = startDraft(lobby("STANDARD"), random, "player-a");
    expect(started.phase).toBe("DRAFTING");
    expect(started.draft?.revealedRacerIds).toHaveLength(6);
    expect(started.draft?.draftOrder).toEqual([
      "player-a",
      "player-b",
      "player-c",
      "player-c",
      "player-b",
      "player-a",
    ]);

    let state = started;
    for (let pick = 0; pick < 6; pick += 1) {
      const draft = state.draft!;
      state = selectDraftRacer(
        state,
        draft.draftOrder[draft.currentPickIndex]!,
        draft.revealedRacerIds[0]!,
      );
    }

    expect(state.draft?.round).toBe(2);
    expect(state.draft?.draftOrder).toEqual([
      "player-b",
      "player-c",
      "player-a",
      "player-a",
      "player-c",
      "player-b",
    ]);

    state = draftAll(state);
    expect(state.draft?.complete).toBe(true);
    expect(state.phase).toBe("RACE_PREPARATION");
    expect(state.players.map((player) => player.racers.length)).toEqual([
      4, 4, 4,
    ]);
    expect(new Set(state.players.flatMap((player) => player.racers)).size).toBe(
      12,
    );

    const race = createRace(state, 1, "player-a");
    expect(race.phase).toBe("RACE_PREPARATION");
    expect(race.currentRace?.raceNumber).toBe(1);
  });

  it("uses ABBAABBA then swaps A/B for the two-player draft", () => {
    const started = startDraft(
      lobby("TWO_PLAYER"),
      new SeededRandomSource("two-player-draft"),
      "player-a",
    );
    expect(started.draft?.revealedRacerIds).toHaveLength(8);
    expect(started.draft?.draftOrder).toEqual([
      "player-a",
      "player-b",
      "player-b",
      "player-a",
      "player-a",
      "player-b",
      "player-b",
      "player-a",
    ]);

    let state = started;
    for (let pick = 0; pick < 8; pick += 1) {
      const draft = state.draft!;
      state = selectDraftRacer(
        state,
        draft.draftOrder[draft.currentPickIndex]!,
        draft.revealedRacerIds[0]!,
      );
    }
    expect(state.draft?.round).toBe(2);
    expect(state.draft?.draftOrder).toEqual([
      "player-b",
      "player-a",
      "player-a",
      "player-b",
      "player-b",
      "player-a",
      "player-a",
      "player-b",
    ]);

    state = draftAll(state);
    expect(state.players.map((player) => player.racers.length)).toEqual([8, 8]);
  });

  it("runs four rotating snake drafts for three-player double racer", () => {
    const started = startDraft(
      lobby("THREE_PLAYER_DOUBLE"),
      new SeededRandomSource("three-player-draft"),
      "player-a",
    );
    expect(started.draft?.totalRounds).toBe(4);
    expect(started.draft?.revealedRacerIds).toHaveLength(6);

    const state = draftAll(started);
    expect(state.draft?.complete).toBe(true);
    expect(state.players.map((player) => player.racers.length)).toEqual([
      8, 8, 8,
    ]);
    expect(new Set(state.players.flatMap((player) => player.racers)).size).toBe(
      24,
    );
  });

  it("keeps the draft pool to the official roster by default", () => {
    const started = startDraft(
      lobby("STANDARD"),
      new SeededRandomSource("official-pool"),
      "player-a",
    );
    const pool = draftPool(started);

    expect(pool).toHaveLength(36);
    expect(new Set(pool).size).toBe(36);
    expect(pool).not.toContain("achilles");
    expect(pool).toContain("alchemist");
  });

  it("adds every implemented custom fan card when the game enables them", () => {
    const started = startDraft(
      customLobby("STANDARD"),
      new SeededRandomSource("custom-pool"),
      "player-a",
    );
    const pool = draftPool(started);

    // 36 original + 367 base fan cards + 24 draftable third-batch cards.
    expect(pool).toHaveLength(427);
    expect(new Set(pool).size).toBe(427);
    expect(pool).toContain("achilles");
    expect(pool).toContain("butterfly");
    expect(pool).toContain("death_worm");
    expect(pool).toContain("delivery_woman");
    expect(pool).toContain("juggernaut");
    expect(pool).toContain("deep_dive");
    expect(pool).not.toContain("agent_f");
    expect(pool).not.toContain("dust_bunnies");
    expect(pool).not.toContain("princess_alt");
    expect(pool.filter((racerId) => racerId === "centaur")).toHaveLength(1);
    expect(pool.filter((racerId) => racerId === "baba_yaga")).toHaveLength(1);
  });

  it("rejects out-of-turn and unavailable picks", () => {
    const started = startDraft(
      lobby("STANDARD"),
      new SeededRandomSource("draft-errors"),
      "player-a",
    );
    const racerId = started.draft!.revealedRacerIds[0]!;
    expect(() => selectDraftRacer(started, "player-b", racerId)).toThrow(
      /not player-b's draft pick/,
    );
    expect(() => selectDraftRacer(started, "player-a", "not-a-racer")).toThrow(
      /not available/,
    );
  });

  it("is deterministic for a given seed", () => {
    const first = startDraft(
      lobby("STANDARD"),
      new SeededRandomSource("repeatable-draft"),
      "player-a",
    );
    const second = startDraft(
      lobby("STANDARD"),
      new SeededRandomSource("repeatable-draft"),
      "player-a",
    );
    expect(first.draft).toEqual(second.draft);
    expect(first.random).toEqual(second.random);
  });

  it("exposes the two-player draft pattern", () => {
    expect(getDraftOrder("TWO_PLAYER", ["a", "b"], 0, 1)).toEqual([
      "a",
      "b",
      "b",
      "a",
      "a",
      "b",
      "b",
      "a",
    ]);
    expect(getDraftOrder("TWO_PLAYER", ["a", "b"], 0, 2)).toEqual([
      "b",
      "a",
      "a",
      "b",
      "b",
      "a",
      "a",
      "b",
    ]);
  });
});
