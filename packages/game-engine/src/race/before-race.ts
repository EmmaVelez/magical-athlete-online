import type { GameState } from "@magical-athlete/shared";
import type { TrackDefinition } from "@magical-athlete/game-data";
import { AbilityEngine } from "../abilities/engine";
import type { AbilityProcessOptions } from "../abilities/engine";
import type { AbilityEvent } from "../abilities/types";
import { SeededRandomSource, type RandomSource } from "../rng/random";

export interface BeforeRaceAbilityOptions {
  engine: AbilityEngine;
  track: TrackDefinition;
  random?: RandomSource;
  decide?: AbilityProcessOptions["decide"];
  autoActivateOptional?: boolean;
  suspendOnDecision?: boolean;
}

/**
 * Resolves every racer's before-race ability once all racers are selected.
 * The active ability changes are part of the racing state, so this runs before
 * the game transitions out of RACE_PREPARATION.
 */
export function resolveBeforeRaceAbilities(
  state: GameState,
  options: BeforeRaceAbilityOptions
): GameState {
  const random =
    options.random ?? SeededRandomSource.fromSerialized(state.random.state);
  const event: AbilityEvent = {
    id: `${state.id}:before-race:${state.eventSequence}`,
    type: "BEFORE_RACE",
    data: {},
    resolutionChainId: `${state.id}:before-race`
  };

  return options.engine.processEvent(state, event, {
    track: options.track,
    random,
    autoActivateOptional: options.autoActivateOptional ?? false,
    decide: options.decide ?? (() => false),
    ...(options.suspendOnDecision === undefined
      ? {}
      : { suspendOnDecision: options.suspendOnDecision })
  }).state;
}
