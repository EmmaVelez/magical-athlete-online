import { describe, expect, it } from "vitest";
import { SeededRandomSource } from "@magical-athlete/game-engine";
import { EasyBot } from "./easy";

describe("EasyBot", () => {
  it("selects only from server-provided legal choices", async () => {
    const bot = new EasyBot("bot-1", new SeededRandomSource("bot-test"));
    const choices = ["racer-a", "racer-b", "racer-c"];
    for (let index = 0; index < 20; index += 1) {
      const selected = await bot.chooseDraftRacer({
        state: {} as never,
        playerId: "bot-1",
        availableRacerIds: choices
      });
      expect(choices).toContain(selected);
    }
  });

  it("fails clearly when no legal action exists", async () => {
    const bot = new EasyBot("bot-1", new SeededRandomSource("bot-test"));
    await expect(
      bot.chooseAction({ state: {} as never, playerId: "bot-1", legalActions: [] })
    ).rejects.toThrow("No legal game actions");
  });
});
