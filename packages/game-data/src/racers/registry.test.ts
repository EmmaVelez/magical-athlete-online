import { describe, expect, it } from "vitest";
import { RACER_IDS, type RacerId, SECOND_WIND_RACER_IDS } from "./types";
import { RACER_LIST, RACERS } from "./registry";
import { RACER_CARD_TEXT } from "./card-text";
import { TRACKS, getSecondCorner } from "../tracks/registry";

describe("racer registry", () => {
  it("contains exactly 36 unique stable racer IDs", () => {
    expect(RACER_IDS).toHaveLength(36);
    expect(new Set(RACER_IDS).size).toBe(36);
  });

  it("contains exactly 36 original racer IDs in RACER_IDS", () => {
    expect(RACER_IDS).toHaveLength(36);
  });

  it("contains exactly 36 Second Wind racer IDs", () => {
    expect(SECOND_WIND_RACER_IDS).toHaveLength(36);
  });

  it("contains 72 total racers in RACER_LIST", () => {
    expect(RACER_LIST).toHaveLength(72);
    expect(Object.keys(RACERS).sort()).toEqual([...RACER_IDS as unknown as string[], ...SECOND_WIND_RACER_IDS as unknown as string[]].sort());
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
      if (secondWindSet.has(id as typeof SECOND_WIND_RACER_IDS[number])) continue;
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
      if (secondWindSet.has(id as typeof SECOND_WIND_RACER_IDS[number])) continue;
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

  it("records the Whirly World whirl pairs", () => {
    const whirls = TRACKS.whirly_world.spaces.filter(
      (space) => space.type === "WHIRL"
    );

    expect(whirls).toHaveLength(12);
    for (const space of whirls) {
      expect(space.warpTo).toBeTypeOf("number");
      const partner = TRACKS.whirly_world.spaces[space.warpTo!];
      expect(partner?.type).toBe("WHIRL");
      expect(partner?.warpTo).toBe(space.index);
    }

    expect(
      whirls
        .filter((space) => space.index < (space.warpTo ?? 0))
        .map((space) => [space.index, space.warpTo])
    ).toEqual([
      [4, 6],
      [8, 12],
      [11, 15],
      [17, 22],
      [20, 23],
      [24, 28]
    ]);
  });

  it("puts the twist boundary on Twisty Twirl only", () => {
    expect(TRACKS.twisty_twirl.twistBoundary).toBe(13);
    expect(TRACKS.whirly_world.twistBoundary).toBeUndefined();
    expect(
      TRACKS.twisty_twirl.spaces.some((space) => space.type === "WHIRL")
    ).toBe(false);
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

        if (space.type === "WHIRL") {
          expect(space.warpTo).toBeTypeOf("number");
          expect(space.warpTo).toBeGreaterThan(0);
          expect(space.warpTo).toBeLessThan(track.finishPosition);
          expect(track.spaces[space.warpTo!]?.type).toBe("WHIRL");
        }
      }

      expect(track.layout.spaceCoordinates).toHaveLength(track.spaces.length);
      expect(track.layout.viewBox).toMatch(/^0 0 \d+ \d+$/);
    }
  });
});
