import { describe, expect, it } from "vitest";
import { RACER_IDS, type RacerId } from "./types";
import { RACER_LIST, RACERS, SECOND_WIND_RACER_IDS } from "./registry";
import { RACER_CARD_TEXT } from "./card-text";
import { TRACKS, getSecondCorner } from "../tracks/registry";

describe("racer registry", () => {
  it("contains 72 unique stable racer IDs (36 original + 36 Second Wind)", () => {
    expect(RACER_IDS).toHaveLength(72);
    expect(new Set(RACER_IDS).size).toBe(72);
    expect(RACER_LIST).toHaveLength(72);
    expect(Object.keys(RACERS).sort()).toEqual([...RACER_IDS].sort());
  });

  it("contains exactly 36 original racer IDs", () => {
    const originalIds = RACER_IDS.filter((id) => !SECOND_WIND_RACER_IDS.includes(id as RacerId));
    expect(originalIds).toHaveLength(36);
  });

  it("contains exactly 36 Second Wind racer IDs", () => {
    expect(SECOND_WIND_RACER_IDS).toHaveLength(36);
  });

  it("uses the registry key as the stable ID", () => {
    for (const [id, racer] of Object.entries(RACERS)) {
      expect(racer.id).toBe(id);
      expect(racer.name.length).toBeGreaterThan(0);
    }
  });

  it("does not enable unverified or unimplemented abilities", () => {
    for (const racer of RACER_LIST) {
      if (racer.verificationStatus !== "VERIFIED") {
        expect(racer.enabled).toBe(false);
      }
      if (racer.implementationStatus !== "IMPLEMENTED") {
        expect(racer.enabled).toBe(false);
      }
    }
  });

  it("records vision-assisted card verification without enabling abilities", () => {
    expect(RACERS.alchemist!.verificationStatus).toBe("VERIFIED");
    expect(RACERS.alchemist!.abilityId).toBe("alchemist_transmute_n_scoot");
    expect(RACERS.baba_yaga!.verificationStatus).toBe("VERIFIED");
    expect(RACERS.baba_yaga!.abilityId).toBe("baba_yaga_leg_it");
    expect(RACERS.alchemist!.enabled).toBe(false);
    expect(RACERS.baba_yaga!.enabled).toBe(false);
  });

  it("records user-resolved edition and association rulings", () => {
    expect(RACERS.blimp!.verificationStatus).toBe("VERIFIED");
    expect(RACERS.blimp!.summary).toMatch(/\+3/);
    expect(RACERS.twin!.verificationStatus).toBe("VERIFIED");
    expect(RACERS.twin!.abilityId).toBe("twin_double_dip");
    expect(RACERS.lackey!.abilityId).toBe("lackey_very_good_sire");
    expect(RACERS.magician!.abilityId).toBe("magician_flop_flip_poof");
  });

  it("has transcription text for every original racer", () => {
    const secondWindSet = new Set(SECOND_WIND_RACER_IDS);
    const missing: string[] = [];
    for (const id of RACER_IDS) {
      if (secondWindSet.has(id)) continue;
      const text = RACER_CARD_TEXT[id];
      if (!text) {
        missing.push(id);
      } else {
        expect(text.originalRules.length).toBeGreaterThan(0);
      }
    }
    expect(missing).toEqual([]);
  });

  it("tracks the audited verification totals", () => {
    const counts = RACER_LIST.reduce<Record<string, number>>((result, racer) => {
      result[racer.verificationStatus] = (result[racer.verificationStatus] ?? 0) + 1;
      return result;
    }, {});
    expect(counts).toEqual({ VERIFIED: 72 });
  });

  it("has transcription text for every original racer", () => {
    const secondWindSet = new Set(SECOND_WIND_RACER_IDS);
    const missing: string[] = [];
    for (const id of RACER_IDS) {
      if (secondWindSet.has(id)) continue;
      const text = RACER_CARD_TEXT[id];
      if (!text) {
        missing.push(id);
      } else {
        expect(text.originalRules.length).toBeGreaterThan(0);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe("track registry", () => {
  it("keeps both original tracks enabled and verified with layout coordinates", () => {
    for (const track of Object.values(TRACKS)) {
      expect(track.enabled).toBe(true);
      expect(track.verificationStatus).toBe("VERIFIED");
      expect(track.layout.spaceCoordinates).toHaveLength(31);
      expect(track.layout.viewBox).toMatch(/^0 0 \d+ \d+$/);
    }
  });

  it("records 30 spaces from START to FINISH on both tracks", () => {
    for (const track of Object.values(TRACKS)) {
      expect(track.finishPosition).toBe(30);
      expect(track.spaces).toHaveLength(31);
      expect(track.spaces.map((space) => space.index)).toEqual(
        Array.from({ length: 31 }, (_, index) => index)
      );
      expect(track.spaces[0]?.type).toBe("START");
      expect(track.spaces[30]?.type).toBe("FINISH");
    }
  });

  it("records the user-verified second corner", () => {
    expect(getSecondCorner(TRACKS.mild_mile)).toBe(15);
    expect(getSecondCorner(TRACKS.wild_wilds)).toBe(15);
  });

  it("has no special spaces on Mild Mile", () => {
    expect(
      TRACKS.mild_mile.spaces.filter((space) => space.type !== "NORMAL")
    ).toHaveLength(2);
  });

  it("records Wild Wilds stars, rocks, and arrows", () => {
    const specials = TRACKS.wild_wilds.spaces.filter(
      (space) => space.type !== "NORMAL" && space.type !== "START" && space.type !== "FINISH"
    );

    expect(
      specials.filter((space) => space.type === "STAR").map((space) => space.index)
    ).toEqual([1, 13]);
    expect(
      specials.filter((space) => space.type === "ROCK").map((space) => space.index)
    ).toEqual([5, 17, 26]);
    expect(
      specials
        .filter((space) => space.type === "ARROW")
        .map((space) => [space.index, space.arrowDelta])
    ).toEqual([
      [7, 3],
      [11, 1],
      [16, -4],
      [23, 2],
      [24, -2]
    ]);
  });

  it("requires contiguous, complete geometry before a track is enabled", () => {
    for (const track of Object.values(TRACKS)) {
      if (!track.enabled) continue;

      expect(track.verificationStatus).toBe("VERIFIED");
      expect(track.finishPosition).toBeGreaterThan(0);
      expect(track.spaces).toHaveLength(track.finishPosition + 1);
      expect(track.spaces.map((space) => space.index)).toEqual(
        Array.from({ length: track.finishPosition + 1 }, (_, index) => index)
      );
      expect(track.spaces[0]?.type).toBe("START");
      expect(track.spaces.at(-1)?.type).toBe("FINISH");
      expect(track.spaces.filter((space) => space.type === "START")).toHaveLength(1);
      expect(track.spaces.filter((space) => space.type === "FINISH")).toHaveLength(1);

      for (const corner of track.corners) {
        expect(corner).toBeGreaterThan(0);
        expect(corner).toBeLessThan(track.finishPosition);
      }

      for (const space of track.spaces) {
        if (space.type === "ARROW") {
          expect(space.arrowDelta).toBeTypeOf("number");
          expect(space.arrowDelta).not.toBe(0);
        }
      }

      expect(track.layout.spaceCoordinates).toHaveLength(track.spaces.length);
      expect(track.layout.viewBox).toMatch(/^0 0 \d+ \d+$/);
    }
  });
});
