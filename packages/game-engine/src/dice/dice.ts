import type { RandomSource } from "../rng/random";

export interface DieRoll {
  sides: number;
  result: number;
  rollIndex: number;
}

/** Uses rejection sampling to avoid modulo bias. */
export function rollDie(random: RandomSource, sides = 6, rollIndex = 0): DieRoll {
  if (!Number.isInteger(sides) || sides < 2 || sides > 0xffffffff) {
    throw new RangeError("Die sides must be an integer between 2 and 2^32 - 1.");
  }

  const limit = Math.floor(0x100000000 / sides) * sides;
  let value = random.nextUint32();
  while (value >= limit) {
    value = random.nextUint32();
  }

  return {
    sides,
    result: (value % sides) + 1,
    rollIndex
  };
}
