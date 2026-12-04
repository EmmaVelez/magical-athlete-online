import { describe, expect, it } from "vitest";
import { CUSTOM_RACER_IDS } from "@magical-athlete/game-data";
import { makeTestGame, prepareRace } from "../helpers/game-state";

describe("custom fan racers", () => {
  it("can be drafted onto a team and selected for a race", () => {
    const lobby = makeTestGame({
      racersByPlayer: {
        "player-a": ["achilles"],
        "player-b": ["alchemist"],
        "player-c": ["banana"]
      }
    });

    const racing = prepareRace(lobby, 1, "player-a", {
      "player-a": ["achilles"],
      "player-b": ["alchemist"],
      "player-c": ["banana"]
    });

    expect(racing.phase).toBe("RACING");
    expect(racing.currentRace?.racers.map((racer) => racer.racerId)).toEqual(
      expect.arrayContaining(["achilles", "alchemist", "banana"])
    );

    const customRacer = racing.currentRace?.racers.find(
      (racer) => racer.racerId === "achilles"
    );
    expect(customRacer?.activeAbilities).toEqual([]);
    expect(CUSTOM_RACER_IDS).toContain("achilles");
  });
});