import { describe, expect, it } from "vitest";
import type { RacerState } from "@magical-athlete/shared";
import { applyTrip, resolveTripAtTurnStart } from "./trip";

const racer: RacerState = {
  instanceId: "racer-a",
  racerId: "banana",
  ownerId: "player-a",
  position: 4,
  tripped: false,
  eliminated: false,
  finished: false,
  activeAbilities: [],
  temporaryModifiers: [],
  temporaryData: {}
};

describe("trip rules", () => {
  it("applies trip independently of a turn counter", () => {
    const tripped = applyTrip(racer);
    expect(tripped.tripped).toBe(true);
    expect(tripped.position).toBe(4);
  });

  it("skips the next main move and recovers at the following turn start", () => {
    const tripped = applyTrip(racer);
    const skipped = resolveTripAtTurnStart(tripped);
    expect(skipped.skipMainMove).toBe(true);
    expect(skipped.racer.tripped).toBe(false);

    const following = resolveTripAtTurnStart(skipped.racer);
    expect(following.skipMainMove).toBe(false);
    expect(following.racer.tripped).toBe(false);
  });

  it("does not alter an untripped racer", () => {
    const result = resolveTripAtTurnStart(racer);
    expect(result.skipMainMove).toBe(false);
    expect(result.racer).toBe(racer);
  });
});
