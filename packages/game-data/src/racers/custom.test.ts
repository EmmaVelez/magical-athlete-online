import { describe, expect, it } from "vitest";
import {
  CUSTOM_RACER_CARD_TEXT,
  CUSTOM_RACER_IDS,
  CUSTOM_RACER_LIST,
  CUSTOM_RACERS,
  customAbilityId,
  getDraftRacerIds
} from "./custom";
import { RACER_IDS } from "./types";

describe("custom fan racer registry", () => {
  it("contains 85 unique fan cards and no official racers", () => {
    expect(CUSTOM_RACER_IDS).toHaveLength(85);
    expect(new Set(CUSTOM_RACER_IDS).size).toBe(85);
    expect(CUSTOM_RACER_LIST).toHaveLength(85);
    expect(Object.keys(CUSTOM_RACERS).sort()).toEqual([...CUSTOM_RACER_IDS].sort());

    const overlap = CUSTOM_RACER_IDS.filter((id) =>
      (RACER_IDS as readonly string[]).includes(id)
    );
    expect(overlap).toEqual([]);
  });

  it("omits fan cards that repeat an official racer", () => {
    for (const repeat of ["centaur", "cheerleader", "coach", "cheetah"]) {
      expect(CUSTOM_RACER_IDS).not.toContain(repeat);
    }
  });

  it("implements abilities for every fan card", () => {
    const implemented = CUSTOM_RACER_LIST.filter(
      (racer) => racer.implementationStatus === "IMPLEMENTED"
    );
    expect(implemented).toHaveLength(85);
    for (const racer of CUSTOM_RACER_LIST) {
      expect(racer.abilityId).toBe(
        customAbilityId(racer.id as keyof typeof CUSTOM_RACERS)
      );
    }
  });

  it("uses the registry key as the stable ID and marks cards as custom", () => {
    for (const [id, racer] of Object.entries(CUSTOM_RACERS)) {
      expect(racer.id).toBe(id);
      expect(racer.custom).toBe(true);
      expect(racer.name.length).toBeGreaterThan(0);
      expect(racer.summary.length).toBeGreaterThan(0);
      if (racer.implementationStatus === "IMPLEMENTED") {
        expect(racer.abilityId).toBe(
          customAbilityId(id as keyof typeof CUSTOM_RACERS)
        );
      } else {
        expect(racer.implementationStatus).toBe("NOT_STARTED");
        expect(racer.abilityId).toBeNull();
      }
      expect(racer.enabled).toBe(false);
      expect(racer.source.document).toBe("magicalAthleteRacers.pdf");
      expect(racer.source.page).toBeGreaterThanOrEqual(1);
      expect(racer.source.page).toBeLessThanOrEqual(10);
    }
  });

  it("records card text for every custom racer", () => {
    expect(Object.keys(CUSTOM_RACER_CARD_TEXT).sort()).toEqual(
      [...CUSTOM_RACER_IDS].sort()
    );
    for (const id of CUSTOM_RACER_IDS) {
      expect(CUSTOM_RACER_CARD_TEXT[id].originalRules.length).toBeGreaterThan(0);
    }
  });

  it("only adds custom racers to the draft when enabled", () => {
    expect(getDraftRacerIds()).toHaveLength(36);
    expect(getDraftRacerIds(false)).not.toContain("achilles");

    const enabled = getDraftRacerIds(true);
    // 36 original + 85 base fan cards + 24 draftable third-batch cards.
    expect(enabled).toHaveLength(145);
    expect(new Set(enabled).size).toBe(145);
    expect(enabled).toContain("achilles");
    expect(enabled).toContain("alchemist");
    expect(enabled).toContain("death_worm");
    expect(enabled).toContain("deep_dive");
    expect(enabled).not.toContain("agent_f");
    expect(enabled).not.toContain("dust_bunnies");
    expect(enabled).not.toContain("princess");
  });
});