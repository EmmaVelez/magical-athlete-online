import type { GameState } from "@magical-athlete/shared";
import type { RandomSource } from "../rng/random";
import { rollDie, type DieRoll } from "./dice";

export interface GameRollResult {
  state: GameState;
  roll: DieRoll;
}

/** Rolls a d6 and records the random-source snapshot in authoritative state. */
export function rollDieForGame(
  state: GameState,
  random: RandomSource,
  sides = 6
): GameRollResult {
  const roll = rollDie(random, sides, state.random.rollCount);
  return {
    roll,
    state: {
      ...state,
      random: {
        ...state.random,
        state: random.serialize(),
        rollCount: state.random.rollCount + 1
      }
    }
  };
}
