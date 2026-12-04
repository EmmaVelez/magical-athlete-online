import { describe, expect, it } from "vitest";
import {
  EasyBot,
  NormalBot,
  runSimulation,
  type BotPlayer,
  type SimulationResult
} from "@magical-athlete/bot-engine";
import { STANDARD_TRACK_SEQUENCE } from "@magical-athlete/game-data";
import { SeededRandomSource } from "@magical-athlete/game-engine";
import type { GameMode } from "@magical-athlete/shared";
import { GameService } from "../../apps/server/src/services/game-service";

type BotKind = "easy" | "normal";

async function simulate(
  mode: GameMode,
  players: number,
  seed: string,
  kind: BotKind = "normal"
): Promise<SimulationResult> {
  const roster = Array.from({ length: players }, (_, index) => ({
    id: `player-${index + 1}`,
    name: `Player ${index + 1}`
  }));

  const bots: Record<string, BotPlayer> = {};
  for (const player of roster) {
    const random = new SeededRandomSource(`${seed}:bot:${player.id}`);
    bots[player.id] =
      kind === "easy"
        ? new EasyBot(player.id, random)
        : new NormalBot(player.id, random);
  }

  return runSimulation({
    service: new GameService(),
    game: {
      id: `sim-${mode}-${seed}`,
      players: roster,
      mode,
      trackSequence: STANDARD_TRACK_SEQUENCE,
      scoringTable: [5, 3, 2, 1],
      seed
    },
    bots
  });
}

describe("bot simulation runner", () => {
  it.each([
    ["STANDARD", 3],
    ["STANDARD", 5],
    ["TWO_PLAYER", 2],
    ["THREE_PLAYER_DOUBLE", 3]
  ] as const)(
    "runs a complete %s tournament with %i players",
    async (mode, players) => {
      const result = await simulate(mode, players, `full-${mode}-${players}`);

      expect(result.errors).toEqual([]);
      expect(result.completed).toBe(true);
      expect(result.phase).toBe("GAME_COMPLETE");
      expect(result.raceResults).toBe(4);
      expect(result.winnerIds.length).toBeGreaterThan(0);
      expect(result.steps).toBeGreaterThan(0);
      expect(result.abilityDecisions).toBeGreaterThanOrEqual(0);
    },
    30_000
  );

  it("is deterministic for the same seed and bots", async () => {
    const first = await simulate("STANDARD", 3, "determinism-seed");
    const second = await simulate("STANDARD", 3, "determinism-seed");

    expect(first.completed).toBe(true);
    expect(second.completed).toBe(true);
    expect(first.winnerIds).toEqual(second.winnerIds);
    expect(first.scores).toEqual(second.scores);
    expect(first.steps).toBe(second.steps);
    expect(first.raceResults).toBe(second.raceResults);
    expect(first.abilityDecisions).toBe(second.abilityDecisions);
  });

  it("completes games with the Easy bot", async () => {
    const result = await simulate("STANDARD", 3, "easy-seed", "easy");

    expect(result.errors).toEqual([]);
    expect(result.completed).toBe(true);
    expect(result.raceResults).toBe(4);
  });

  it.each([
  [
    "Suckerfish/Scoocher mutual re-trigger",
    "demo:three-player-double:1"
  ],
  [
    "Huge Baby/Scoocher oscillation",
    "stress:three-player-double:80"
  ]
])(
  "stops a %s loop",
  async (_label, seed) => {
    const result = await simulate("THREE_PLAYER_DOUBLE", 3, seed);

    expect(result.errors).toEqual([]);
    expect(result.completed).toBe(true);
    expect(result.raceResults).toBe(4);
  },
  30_000
);
});