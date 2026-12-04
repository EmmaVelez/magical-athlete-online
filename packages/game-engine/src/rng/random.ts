export interface RandomSource {
  nextUint32(): number;
  serialize(): string;
}

/**
 * Deterministic PRNG for reproducible tests and bot simulations.
 * Production dice must use a cryptographically secure server-side source.
 */
export class SeededRandomSource implements RandomSource {
  private state: [number, number, number, number];

  constructor(seed: string, serializedState?: string) {
    if (seed.length === 0) {
      throw new Error("A deterministic random seed must not be empty.");
    }

    let hash = 2166136261;
    for (let index = 0; index < seed.length; index += 1) {
      hash ^= seed.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }

    this.state = [0, 0, 0, 0].map((_, index) => {
      hash += 0x9e3779b9 + index;
      let value = hash;
      value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
      value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
      return (value ^ (value >>> 15)) >>> 0;
    }) as [number, number, number, number];

    if (this.state.every((value) => value === 0)) {
      this.state[0] = 1;
    }

    if (serializedState !== undefined) {
      this.state = parseSerializedState(serializedState);
    }
  }

  static fromSerialized(serializedState: string): SeededRandomSource {
    return new SeededRandomSource("snapshot", serializedState);
  }

  nextUint32(): number {
    const [s0, s1, s2, s3] = this.state;
    const result = Math.imul(rotateLeft(Math.imul(s1, 5), 7), 9) >>> 0;
    const t = s1 << 9;

    this.state[2] = (s2 ^ s0) >>> 0;
    this.state[3] = (s3 ^ s1) >>> 0;
    this.state[1] = (s1 ^ this.state[2]) >>> 0;
    this.state[0] = (s0 ^ this.state[3]) >>> 0;
    this.state[2] = (this.state[2] ^ t) >>> 0;
    this.state[3] = rotateLeft(this.state[3], 11);

    return result;
  }

  serialize(): string {
    return this.state.join(".");
  }
}

function rotateLeft(value: number, shift: number): number {
  return ((value << shift) | (value >>> (32 - shift))) >>> 0;
}

function parseSerializedState(serialized: string): [number, number, number, number] {
  const parts = serialized.split(".");
  if (parts.length !== 4) {
    throw new Error("Serialized random state must contain four 32-bit words.");
  }

  const words = parts.map((part) => {
    if (!/^\d+$/.test(part)) {
      throw new Error("Serialized random state contains an invalid word.");
    }
    const value = Number(part);
    if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) {
      throw new Error("Serialized random state word is out of range.");
    }
    return value >>> 0;
  });

  if (words.every((value) => value === 0)) {
    throw new Error("Serialized random state must not be all zero.");
  }

  return words as [number, number, number, number];
}
