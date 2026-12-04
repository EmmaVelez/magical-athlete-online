import { describe, expect, it } from "vitest";
import type { GameSettings } from "@magical-athlete/shared";
import { createInitialGameState, type NewGamePlayer } from "./create-game";

const settings: GameSettings = {
  mode: "STANDARD",
  maxPlayers: 3,
  trackSequence: ["mild_mile", "wild_wilds", "mild_mile", "wild_wilds"],
  scoringTable: [5, 3, 2, 1],
  allowBots: true,
  privateRoom: true,
  expansionSet: "original"
};

const players: NewGamePlayer[] = [
  { id: "player-a", name: "Alice", type: "HUMAN" },
  { id: "player-b", name: "Bob", type: "HUMAN" },
  { id: "player-c", name: "Easy Bot", type: "BOT", botDifficulty: "EASY" }
];

describe("createInitialGameState", () => {
  it("creates a versioned authoritative initial state", () => {
    const state = createInitialGameState({
      id: "game-1",
      settings,
      players,
      seed: "test-seed"
    });

    expect(state.version).toBe(1);
    expect(state.phase).toBe("WAITING_FOR_PLAYERS");
    expect(state.players).toHaveLength(3);
    expect(state.players.map((player) => player.score)).toEqual([0, 0, 0]);
    expect(state.tournament.trackSequence).toEqual(settings.trackSequence);
    expect(state.currentRace).toBeNull();
    expect(state.eventSequence).toBe(0);
  });

  it("copies mutable settings arrays", () => {
    const state = createInitialGameState({
      id: "game-1",
      settings,
      players,
      seed: "test-seed"
    });
    expect(state.settings.trackSequence).not.toBe(settings.trackSequence);
    expect(state.settings.scoringTable).not.toBe(settings.scoringTable);
  });

  it("rejects an invalid player count for the selected mode", () => {
    expect(() =>
      createInitialGameState({
        id: "game-1",
        settings,
        players: players.slice(0, 2),
        seed: "test-seed"
      })
    ).toThrow(/requires 3-6 players/);
  });

  it("rejects duplicate player IDs", () => {
    expect(() =>
      createInitialGameState({
        id: "game-1",
        settings,
        players: [players[0]!, players[0]!, players[1]!],
        seed: "test-seed"
      })
    ).toThrow(/Duplicate player ID/);
  });

  it("is deterministic for a given seed", () => {
    const first = createInitialGameState({ id: "game-1", settings, players, seed: "repeatable" });
    const second = createInitialGameState({ id: "game-1", settings, players, seed: "repeatable" });
    expect(first).toEqual(second);
  });
});
