import { describe, expect, it } from "vitest";
import {
  ALT_CUSTOM_RACER_IDS,
  ALT_CUSTOM_RACERS,
  getAltDraftRacerIds,
  getAnyRacer,
  getDraftRacerIds,
} from "@magical-athlete/game-data";
import {
  endTurn,
  moveActiveRacer,
  rollMainMove,
  SeededRandomSource,
} from "@magical-athlete/game-engine";
import {
  makeTestGame,
  makeTestTrack,
  prepareRace,
} from "../helpers/game-state";

describe("third custom racer batch", () => {
  it("catalogues all 27 cards and exposes names/abilities", () => {
    expect(ALT_CUSTOM_RACER_IDS).toHaveLength(27);
    for (const racer of Object.values(ALT_CUSTOM_RACERS)) {
      expect(racer.name.length).toBeGreaterThan(0);
      expect(racer.summary.length).toBeGreaterThan(0);
      expect(racer.custom).toBe(true);
      expect(racer.source.document).toBe("custom-racer-sheets.pdf");
    }
    expect(getAnyRacer("deep_dive")?.name).toBe("Deep Dive");
    expect(getAnyRacer("spaceman")?.abilityName).toBe("Moonwalk");
    expect(getAnyRacer("my_mum")?.name).toBe("My Mum");
  });

  it("adds only non-blocked cards to the custom draft pool", () => {
    const draftable = getAltDraftRacerIds();
    expect(draftable).toHaveLength(24);
    expect(draftable).toContain("deep_dive");
    expect(draftable).not.toContain("agent_f");
    expect(draftable).not.toContain("dust_bunnies");
    expect(draftable).not.toContain("princess_alt");

    const pool = getDraftRacerIds(true);
    for (const id of draftable) expect(pool).toContain(id);
  });

  it("fields Burger & Pizza's second racer and activates both", () => {
    const initial = makeTestGame({
      racersByPlayer: {
        "player-a": ["burger_and_pizza"],
        "player-b": ["achilles"],
        "player-c": ["acrobat"],
      },
    });
    let state = prepareRace(initial, 1, "player-a", {
      "player-a": ["burger_and_pizza"],
      "player-b": ["achilles"],
      "player-c": ["acrobat"],
    });

    const burgers = state.currentRace!.racers.filter(
      (racer) => racer.ownerId === "player-a",
    );
    expect(burgers).toHaveLength(2);
    expect(
      burgers.some((racer) => racer.temporaryData.burgerTwin === true),
    ).toBe(true);

    const track = makeTestTrack("mild_mile", 30);
    const random = new SeededRandomSource("burger");
    const first = burgers.find(
      (racer) => racer.temporaryData.burgerTwin !== true,
    )!;
    const second = burgers.find(
      (racer) => racer.temporaryData.burgerTwin === true,
    )!;

    let rolled = rollMainMove(state, random, first.instanceId).state;
    let moved = moveActiveRacer(rolled, track).state;
    let next = endTurn(moved);
    expect(next.currentTurnPlayerId).toBe("player-a");
    expect(next.currentRace!.turnStage).toBe("AWAITING_ROLL");

    rolled = rollMainMove(next, random, second.instanceId).state;
    moved = moveActiveRacer(rolled, track).state;
    next = endTurn(moved);
    expect(next.currentTurnPlayerId).toBe("player-b");
  });
});
