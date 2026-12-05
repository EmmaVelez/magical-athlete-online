import { describe, expect, it } from "vitest";
import {
  CUSTOM_IMPLEMENTED_RACER_IDS,
  CUSTOM_RACER_CARD_TEXT,
  CUSTOM_RACER_IDS,
  CUSTOM_RACER_LIST,
  CUSTOM_RACERS,
  customAbilityId,
  getDraftRacerIds,
} from "./custom";
import { RACER_IDS, SECOND_WIND_RACER_IDS } from "./types";

describe("custom fan racer registry", () => {
  it("contains 367 unique fan cards and no official racers", () => {
    expect(CUSTOM_RACER_IDS).toHaveLength(367);
    expect(new Set(CUSTOM_RACER_IDS).size).toBe(367);
    expect(CUSTOM_RACER_LIST).toHaveLength(367);
    expect(Object.keys(CUSTOM_RACERS).sort()).toEqual(
      [...CUSTOM_RACER_IDS].sort(),
    );

    const overlap = CUSTOM_RACER_IDS.filter((id) =>
      (RACER_IDS as readonly string[]).includes(id),
    );
    expect(overlap).toEqual([]);

    const secondWindOverlap = CUSTOM_RACER_IDS.filter((id) =>
      (SECOND_WIND_RACER_IDS as readonly string[]).includes(id),
    );
    expect(secondWindOverlap).toEqual([]);
  });

  it("omits fan cards that repeat an official racer", () => {
    for (const repeat of [
      "centaur",
      "cheerleader",
      "coach",
      "cheetah",
      "genius",
      "icarus",
      "inch_worm",
    ]) {
      expect(CUSTOM_RACER_IDS).not.toContain(repeat);
    }
  });

  it("implements abilities for every implemented fan card", () => {
    const implemented = CUSTOM_RACER_LIST.filter(
      (racer) => racer.implementationStatus === "IMPLEMENTED",
    );
    expect(implemented).toHaveLength(367);
    expect(CUSTOM_IMPLEMENTED_RACER_IDS).toHaveLength(367);
    for (const racer of implemented) {
      expect(racer.abilityId).toBe(
        customAbilityId(racer.id as keyof typeof CUSTOM_RACERS),
      );
    }
  });

  it("implements the pages 11-20 cards", () => {
    const later = CUSTOM_RACER_LIST.filter(
      (racer) => racer.source.page >= 11 && racer.source.page <= 20,
    );
    expect(later).toHaveLength(87);
    for (const racer of later) {
      expect(racer.implementationStatus).toBe("IMPLEMENTED");
      expect(racer.abilityId).toBe(
        customAbilityId(racer.id as keyof typeof CUSTOM_RACERS),
      );
      expect(racer.summary.length).toBeGreaterThan(0);
    }
  });

  it("implements the pages 21-30 cards", () => {
    const nextBatch = CUSTOM_RACER_LIST.filter(
      (racer) => racer.source.page >= 21 && racer.source.page <= 30,
    );
    expect(nextBatch).toHaveLength(90);
    for (const racer of nextBatch) {
      expect(racer.implementationStatus).toBe("IMPLEMENTED");
      expect(racer.abilityId).toBe(
        customAbilityId(racer.id as keyof typeof CUSTOM_RACERS),
      );
      expect(racer.source.document).toBe("magicalAthleteRacers21-30.pdf");
      expect(racer.summary.length).toBeGreaterThan(0);
    }
    expect(CUSTOM_IMPLEMENTED_RACER_IDS).toContain("kappa");
    expect(CUSTOM_IMPLEMENTED_RACER_IDS).toContain("pteranodon");
  });

  it("implements the pages 31-42 cards", () => {
    const latestBatch = CUSTOM_RACER_LIST.filter(
      (racer) => racer.source.page >= 31,
    );
    expect(latestBatch).toHaveLength(105);
    for (const racer of latestBatch) {
      expect(racer.implementationStatus).toBe("IMPLEMENTED");
      expect(racer.abilityId).toBe(
        customAbilityId(racer.id as keyof typeof CUSTOM_RACERS),
      );
      expect(racer.source.document).toBe("magicalAthleteRacers31-42.pdf");
      expect(racer.summary.length).toBeGreaterThan(0);
      expect(
        CUSTOM_RACER_CARD_TEXT[racer.id].originalRules.length,
      ).toBeGreaterThan(0);
    }
    expect(CUSTOM_IMPLEMENTED_RACER_IDS).toContain("puppeteer");
    expect(CUSTOM_IMPLEMENTED_RACER_IDS).toContain("zeus");
  });

  it("uses the registry key as the stable ID and marks cards as custom", () => {
    for (const [id, racer] of Object.entries(CUSTOM_RACERS)) {
      expect(racer.id).toBe(id);
      expect(racer.custom).toBe(true);
      expect(racer.name.length).toBeGreaterThan(0);
      expect(racer.summary.length).toBeGreaterThan(0);
      if (racer.implementationStatus === "IMPLEMENTED") {
        expect(racer.abilityId).toBe(
          customAbilityId(id as keyof typeof CUSTOM_RACERS),
        );
      } else {
        expect(racer.implementationStatus).toBe("NOT_STARTED");
        expect(racer.abilityId).toBeNull();
      }
      expect(racer.enabled).toBe(false);
      expect([
        "magicalAthleteRacers.pdf",
        "magicalAthleteRacers11-20.pdf",
        "magicalAthleteRacers21-30.pdf",
        "magicalAthleteRacers31-42.pdf",
      ]).toContain(racer.source.document);
      expect(racer.source.page).toBeGreaterThanOrEqual(1);
      expect(racer.source.page).toBeLessThanOrEqual(42);
    }
  });

  it("records card text for every custom racer", () => {
    expect(Object.keys(CUSTOM_RACER_CARD_TEXT).sort()).toEqual(
      [...CUSTOM_RACER_IDS].sort(),
    );
    for (const id of CUSTOM_RACER_IDS) {
      expect(CUSTOM_RACER_CARD_TEXT[id].originalRules.length).toBeGreaterThan(
        0,
      );
    }
  });

  it("only adds custom racers to the draft when enabled", () => {
    expect(getDraftRacerIds()).toHaveLength(36);
    expect(getDraftRacerIds(false)).not.toContain("achilles");

    const enabled = getDraftRacerIds(true);
    // 36 original + 367 base fan cards + 24 draftable third-batch cards.
    expect(enabled).toHaveLength(427);
    expect(new Set(enabled).size).toBe(427);
    expect(enabled).toContain("achilles");
    expect(enabled).toContain("alchemist");
    expect(enabled).toContain("death_worm");
    expect(enabled).toContain("delivery_woman");
    expect(enabled).toContain("juggernaut");
    expect(enabled).toContain("kappa");
    expect(enabled).toContain("pteranodon");
    expect(enabled).toContain("deep_dive");
    expect(enabled).not.toContain("agent_f");
    expect(enabled).not.toContain("dust_bunnies");
    expect(enabled).not.toContain("princess_alt");
  });
});
