import { describe, expect, it } from "vitest";
import type { GameState, LegalAction } from "@magical-athlete/shared";
import { SeededRandomSource } from "@magical-athlete/game-engine";
import { NormalBot } from "./normal";

function makeBot() {
  return new NormalBot("bot-1", new SeededRandomSource("normal-bot-test"));
}

function legal(
  type: string,
  parameters: Record<string, unknown> = {}
): LegalAction {
  return {
    type,
    label: type,
    description: type,
    playerId: "bot-1",
    parameters,
    available: true
  };
}

function stateWithRacers(
  racers: Array<{ instanceId: string; position: number }>
): GameState {
  return {
    currentRace: {
      racers: racers.map((racer) => ({
        ...racer,
        racerId: racer.instanceId,
        ownerId: "player-1",
        tripped: false,
        eliminated: false,
        finished: false,
        activeAbilities: [],
        temporaryModifiers: [],
        temporaryData: {}
      }))
    }
  } as unknown as GameState;
}

describe("NormalBot", () => {
  it("selects the only legal action", async () => {
    const bot = makeBot();
    const action = legal("GAME:ROLL_DIE");
    await expect(
      bot.chooseAction({
        state: {} as never,
        playerId: "bot-1",
        legalActions: [action]
      })
    ).resolves.toBe(action);
  });

  it("fails clearly when no legal action exists", async () => {
    const bot = makeBot();
    await expect(
      bot.chooseAction({
        state: {} as never,
        playerId: "bot-1",
        legalActions: []
      })
    ).rejects.toThrow("No legal game actions");
  });

  it("prefers progress actions over later-phase actions", async () => {
    const bot = makeBot();
    const selected = await bot.chooseAction({
      state: {} as never,
      playerId: "bot-1",
      legalActions: [legal("GAME:ROLL_DIE"), legal("GAME:END_TURN")]
    });
    expect(selected.type).toBe("GAME:END_TURN");
  });

  it("targets the racer furthest along the track", async () => {
    const bot = makeBot();
    const state = stateWithRacers([
      { instanceId: "behind", position: 2 },
      { instanceId: "leader", position: 9 },
      { instanceId: "middle", position: 5 }
    ]);

    await expect(
      bot.chooseAbilityTarget({
        state,
        playerId: "bot-1",
        abilityId: "hypnotist",
        legalTargetIds: ["behind", "middle", "leader"]
      })
    ).resolves.toBe("leader");
  });

  it("returns null when an ability has no legal targets", async () => {
    const bot = makeBot();
    await expect(
      bot.chooseAbilityTarget({
        state: stateWithRacers([]),
        playerId: "bot-1",
        abilityId: "hypnotist",
        legalTargetIds: []
      })
    ).resolves.toBeNull();
  });

  it("drafts only from the provided choices", async () => {
    const bot = makeBot();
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
});