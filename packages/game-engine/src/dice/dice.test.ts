import { describe, expect, it } from "vitest";
import { rollDie } from "./dice";
import { SeededRandomSource } from "../rng/random";

describe("rollDie", () => {
  it("produces values in the inclusive die range", () => {
    const random = new SeededRandomSource("range-test");
    for (let index = 0; index < 10_000; index += 1) {
      const roll = rollDie(random, 6, index);
      expect(roll.result).toBeGreaterThanOrEqual(1);
      expect(roll.result).toBeLessThanOrEqual(6);
      expect(roll.rollIndex).toBe(index);
    }
  });

  it("is reproducible from the same seed", () => {
    const first = new SeededRandomSource("repeatable-dice");
    const second = new SeededRandomSource("repeatable-dice");
    const firstRolls = Array.from({ length: 20 }, (_, index) => rollDie(first, 6, index).result);
    const secondRolls = Array.from({ length: 20 }, (_, index) => rollDie(second, 6, index).result);
    expect(firstRolls).toEqual(secondRolls);
  });

  it("serializes and restores state for snapshots", () => {
    const random = new SeededRandomSource("snapshot-test");
    const before = random.serialize();
    random.nextUint32();
    expect(random.serialize()).not.toBe(before);

    const snapshot = random.serialize();
    const expected = random.nextUint32();
    const restored = SeededRandomSource.fromSerialized(snapshot);
    expect(restored.nextUint32()).toBe(expected);
  });

  it("rejects invalid dice", () => {
    const random = new SeededRandomSource("invalid-die");
    expect(() => rollDie(random, 1)).toThrow(RangeError);
    expect(() => rollDie(random, 2.5)).toThrow(RangeError);
  });
});
