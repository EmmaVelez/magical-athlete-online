import type { DieRoll } from "../dice/dice";
import { rollDieForGame } from "../dice/game-random";
import { SeededRandomSource, type RandomSource } from "../rng/random";
import type {
  GameState,
  PendingAction,
  RaceState,
  RacerState,
  AbilityTrigger,
} from "@magical-athlete/shared";
import { CentralMovementEngine } from "../movement/central-movement-engine";
import type { MovementEngine, MovementResult } from "../movement/types";
import { transitionPhase } from "../state/transitions";
import { applyTrip, resolveTripAtTurnStart } from "../state/trip";
import type { TrackDefinition } from "@magical-athlete/game-data";
import {
  AbilityDecisionRequiredError,
  AbilityEngine,
} from "../abilities/engine";
import type { AbilityProcessOptions } from "../abilities/engine";
import type { AbilityEvent } from "../abilities/types";
import {
  eliminateByTwist,
  maybeTriggerTwist,
  resolveTurnEndTwist,
} from "../twists/resolve";

export interface TurnAbilityOptions {
  engine: AbilityEngine;
  track: TrackDefinition;
  random?: RandomSource;
  decide?: AbilityProcessOptions["decide"];
  autoActivateOptional?: boolean;
  suspendOnDecision?: boolean;
}

export interface MainMoveRollResult {
  state: GameState;
  roll: DieRoll | null;
  skipped: boolean;
  reason?: "TRIPPED" | "NO_ACTIVE_RACER" | "ABILITY_SKIPPED";
}

export function rollMainMove(
  state: GameState,
  random: RandomSource,
  racerInstanceId?: string,
  ability?: TurnAbilityOptions,
): MainMoveRollResult {
  assertSupportedTurnRules(state);
  const race = requireRace(state);
  if (state.phase !== "RACING") {
    throw new Error("Main moves can only be rolled while racing.");
  }
  if (race.turnStage === "AWAITING_MOVE") {
    throw new Error("The active racer has already rolled.");
  }
  if (race.turnStage === "TURN_COMPLETE") {
    throw new Error("The current turn is already complete.");
  }

  const racer = findActiveRacer(
    race,
    state.currentTurnPlayerId,
    race.activatedRacerIds ?? [],
    racerInstanceId,
  );
  if (!racer) {
    return {
      state: {
        ...state,
        currentRace: { ...race, turnStage: "TURN_COMPLETE", lastRoll: null },
      },
      roll: null,
      skipped: true,
      reason: "NO_ACTIVE_RACER",
    };
  }

  if (racer.tripped) {
    const trip = resolveTripAtTurnStart(racer);
    const updatedRace = replaceRacer(race, trip.racer, {
      activeRacerInstanceId: racer.instanceId,
      turnStage: "TURN_COMPLETE",
      lastRoll: null,
      activatedRacerIds: [...(race.activatedRacerIds ?? []), racer.instanceId],
    });
    return {
      state: { ...state, currentRace: updatedRace },
      roll: null,
      skipped: true,
      reason: "TRIPPED",
    };
  }

  let currentState: GameState = {
    ...state,
    currentRace: {
      ...race,
      activeRacerInstanceId: racer.instanceId,
      turnStage: "AWAITING_ROLL",
      lastRoll: null,
      mainMoveOverride: null,
      skipRoll: false,
      tripAfterMove: false,
      turnStartPosition: racer.position,
    },
  };

  if (ability) {
    const options = abilityOptions(ability, random);
    const started = ability.engine.processEvent(
      currentState,
      createAbilityEvent(
        currentState,
        "RACER_TURN_STARTED",
        { racerId: racer.instanceId },
        racer.instanceId,
      ),
      options,
    );
    currentState = started.state;

    if (currentState.currentRace?.turnStage === "TURN_COMPLETE") {
      return {
        state: markActivated(currentState, racer.instanceId),
        roll: null,
        skipped: true,
        reason: "ABILITY_SKIPPED",
      };
    }

    const beforeMove = ability.engine.processEvent(
      currentState,
      createAbilityEvent(
        currentState,
        "BEFORE_MAIN_MOVE",
        { racerId: racer.instanceId },
        racer.instanceId,
      ),
      options,
    );
    currentState = beforeMove.state;

    if (currentState.currentRace?.turnStage === "TURN_COMPLETE") {
      return {
        state: markActivated(currentState, racer.instanceId),
        roll: null,
        skipped: true,
        reason: "ABILITY_SKIPPED",
      };
    }
  }

  if (currentState.currentRace?.skipRoll) {
    return {
      state: {
        ...currentState,
        currentRace: {
          ...currentState.currentRace,
          turnStage: "AWAITING_MOVE",
          lastRoll: 0,
        },
      },
      roll: null,
      skipped: false,
    };
  }

  const fixedRoll = fixedMainMoveRoll(currentState);
  let lastRoll: DieRoll;
  if (fixedRoll !== undefined) {
    // T-09 Cease of Randomness: this player's roll is fixed for the race.
    lastRoll = {
      sides: 6,
      result: fixedRoll,
      rollIndex: currentState.random.rollCount,
    };
    currentState = {
      ...currentState,
      currentRace: {
        ...currentState.currentRace!,
        turnStage: "AWAITING_MOVE",
        lastRoll: fixedRoll,
      },
    };
  } else {
    const priorRoll =
      currentState.currentRace?.lastRoll ??
      currentState.currentRace?.previousRoll ??
      null;
    const firstRoll = rollDieForGame(currentState, random);
    lastRoll = firstRoll.roll;
    currentState = {
      ...firstRoll.state,
      currentRace: {
        ...firstRoll.state.currentRace!,
        turnStage: "AWAITING_MOVE",
        previousRoll: priorRoll,
        lastRoll: lastRoll.result,
      },
    };
  }

  if (ability) {
    const options = abilityOptions(ability, random);
    const rolledAbility = ability.engine.processEvent(
      currentState,
      createAbilityEvent(
        currentState,
        "MAIN_MOVE_ROLLED",
        { rollerRacerId: racer.instanceId, roll: lastRoll.result },
        racer.instanceId,
      ),
      options,
    );
    currentState = {
      ...rolledAbility.state,
      currentRace: {
        ...rolledAbility.state.currentRace!,
        activeRacerInstanceId: racer.instanceId,
        lastRoll: lastRoll.result,
      },
    };

    if (currentState.currentRace?.turnStage === "TURN_COMPLETE") {
      return {
        state: markActivated(currentState, racer.instanceId),
        roll: lastRoll,
        skipped: true,
        reason: "ABILITY_SKIPPED",
      };
    }

    if (
      ability.engine.hasAbilityHandler(
        currentState,
        racer.instanceId,
        "magician_reroll",
      )
    ) {
      for (let attempt = 1; attempt <= 2; attempt += 1) {
        const trigger: AbilityTrigger = {
          id: `${currentState.id}:magician:${racer.instanceId}:${attempt}`,
          abilityId: "magician_flop_flip_poof",
          ownerRacerId: racer.instanceId,
          triggeringEvent: "MAIN_MOVE_ROLLED",
          priority: 0,
          optional: true,
          parameters: {
            rerollNumber: attempt,
            currentRoll: lastRoll.result,
          },
          resolutionChainId: `${currentState.id}:turn:${currentState.currentRace?.raceNumber ?? 0}`,
        };
        const decision = ability.decide
          ? ability.decide(trigger, currentState)
          : ability.autoActivateOptional === true;
        if (decision === undefined && ability.suspendOnDecision) {
          const owner = currentState.currentRace?.racers.find(
            (candidate) => candidate.instanceId === racer.instanceId,
          );
          const pending: PendingAction = {
            id: `${trigger.id}:decision`,
            type: "ABILITY_DECISION",
            playerId: owner?.ownerId ?? "",
            optional: true,
            abilityId: "magician_flop_flip_poof",
            prompt: `Use Flop Flip Poof to reroll the ${lastRoll.result}?`,
            parameters: {
              triggerId: trigger.id,
              kind: "ABILITY_ACTIVATION",
              rerollNumber: attempt,
              currentRoll: lastRoll.result,
              roll: lastRoll.result,
            },
          };
          throw new AbilityDecisionRequiredError(pending, currentState);
        }
        const activate =
          decision === true ||
          (typeof decision === "object" && decision.activate);
        if (!activate) break;

        const fixedReroll = fixedMainMoveRoll(currentState);
        if (fixedReroll !== undefined) {
          lastRoll = {
            sides: 6,
            result: fixedReroll,
            rollIndex: currentState.random.rollCount,
          };
          currentState = {
            ...currentState,
            currentRace: {
              ...currentState.currentRace!,
              activeRacerInstanceId: racer.instanceId,
              turnStage: "AWAITING_MOVE",
              lastRoll: fixedReroll,
            },
          };
        } else {
          const priorRoll =
            currentState.currentRace?.lastRoll ??
            currentState.currentRace?.previousRoll ??
            null;
          const rerolled = rollDieForGame(currentState, random);
          lastRoll = rerolled.roll;
          currentState = {
            ...rerolled.state,
            currentRace: {
              ...rerolled.state.currentRace!,
              activeRacerInstanceId: racer.instanceId,
              turnStage: "AWAITING_MOVE",
              previousRoll: priorRoll,
              lastRoll: lastRoll.result,
            },
          };
        }

        currentState = restoreActiveRacer(
          currentState,
          ability.engine.processEvent(
            currentState,
            createAbilityEvent(
              currentState,
              "DIE_REROLLED",
              { rollerRacerId: racer.instanceId, roll: lastRoll.result },
              racer.instanceId,
            ),
            options,
          ),
          racer.instanceId,
          lastRoll.result,
        );

        currentState = restoreActiveRacer(
          currentState,
          ability.engine.processEvent(
            currentState,
            createAbilityEvent(
              currentState,
              "ABILITY_ACTIVATED",
              {
                abilityId: "magician_flop_flip_poof",
                ownerRacerId: racer.instanceId,
                activations: 1,
              },
              racer.instanceId,
            ),
            options,
          ),
          racer.instanceId,
          lastRoll.result,
        );

        currentState = restoreActiveRacer(
          currentState,
          ability.engine.processEvent(
            currentState,
            createAbilityEvent(
              currentState,
              "MAIN_MOVE_ROLLED",
              { rollerRacerId: racer.instanceId, roll: lastRoll.result },
              racer.instanceId,
            ),
            options,
          ),
          racer.instanceId,
          lastRoll.result,
        );

        if (currentState.currentRace?.turnStage === "TURN_COMPLETE") {
          return {
            state: markActivated(currentState, racer.instanceId),
            roll: lastRoll,
            skipped: true,
            reason: "ABILITY_SKIPPED",
          };
        }
      }
    }
  }

  return {
    state: currentState,
    roll: lastRoll,
    skipped: false,
  };
}

function restoreActiveRacer(
  current: GameState,
  resolution: { state: GameState },
  racerInstanceId: string,
  lastRoll: number,
): GameState {
  return {
    ...resolution.state,
    currentRace: {
      ...resolution.state.currentRace!,
      activeRacerInstanceId: racerInstanceId,
      lastRoll,
    },
  };
}

export function moveActiveRacer(
  state: GameState,
  track: TrackDefinition,
  movementEngine: MovementEngine = new CentralMovementEngine(),
  ability?: TurnAbilityOptions,
): MovementResult {
  assertSupportedTurnRules(state);
  const race = requireRace(state);
  if (state.phase !== "RACING" || race.turnStage !== "AWAITING_MOVE") {
    throw new Error("No rolled main move is awaiting resolution.");
  }
  if (!race.activeRacerInstanceId || typeof race.lastRoll !== "number") {
    throw new Error("The active racer or roll is missing.");
  }
  const activeRacerInstanceId = race.activeRacerInstanceId;
  const rolledAmount = race.mainMoveOverride ?? race.lastRoll;
  const twistBonus = race.twist?.mainMoveBonus ?? 0;
  const baseAmount = rolledAmount === 0 ? 0 : rolledAmount + twistBonus;

  const random =
    ability?.random ?? SeededRandomSource.fromSerialized(state.random.state);
  const options = ability ? abilityOptions(ability, random) : undefined;
  const amount = options
    ? ability!.engine.getMainMoveAmount(
        state,
        activeRacerInstanceId,
        baseAmount,
        options,
      )
    : baseAmount;

  if (race.twist?.scryingPool === true && amount >= 6) {
    // T-07 Scrying Pool Hazard: a Main Move of 6+ eliminates the runner.
    const eliminated = eliminateByTwist(
      state,
      activeRacerInstanceId,
      "scrying_pool_hazard",
    );
    const activated = race.activatedRacerIds ?? [];
    return {
      state: {
        ...eliminated,
        random: {
          ...eliminated.random,
          state: random.serialize(),
        },
        currentRace: {
          ...eliminated.currentRace!,
          turnStage: "TURN_COMPLETE",
          lastRoll: race.lastRoll ?? null,
          mainMoveOverride: null,
          skipRoll: false,
          tripAfterMove: false,
          turnStartPosition: null,
          activatedRacerIds: activated.includes(activeRacerInstanceId)
            ? activated
            : [...activated, activeRacerInstanceId],
        },
      },
      movements: [],
      stoppedRacerIds: [],
      sharedWithRacerIds: [],
      passedRacerIds: [],
      finishedRacerIds: [],
      skippedRacerIds: [],
    };
  }

  const finishRequirement = ability
    ? ability.engine.getFinishRequirement(state, activeRacerInstanceId)
    : undefined;
  // Argus blocks racers who move past him with a die roll. Fixed "instead of
  // your turn" abilities skip the roll and may pass him.
  const barrierPosition =
    ability && !race.skipRoll
      ? ability.engine.getMovementBarrier(state, activeRacerInstanceId)
      : undefined;
  const minimumPosition = ability
    ? ability.engine.getMinimumPosition(state, activeRacerInstanceId)
    : undefined;
  const stopBeforeFinish = ability
    ? ability.engine.shouldStopBeforeFinish(state, activeRacerInstanceId)
    : false;

  const activeRacerBeforeMove = race.racers.find(
    (racer) => racer.instanceId === activeRacerInstanceId,
  );
  const ignoreTrackEffects =
    activeRacerBeforeMove?.temporaryData.ignoreTrackEffects === true;

  const result = movementEngine.move(
    state,
    {
      racerInstanceId: activeRacerInstanceId,
      amount,
      movementType: "MAIN_MOVE",
      countsAsMove: true,
      countsForPassing: true,
      triggersOnStop: !ignoreTrackEffects,
      resolutionChainId: `${state.id}:turn:${race.raceNumber}:${state.eventSequence}`,
      ...(finishRequirement === "EXACT" || finishRequirement === "BOUNCE"
        ? { finishRequirement }
        : {}),
      skipOccupiedSpaces: ability
        ? ability.engine.hasAbilityHandler(
            state,
            activeRacerInstanceId,
            "leaptoad_jumpfrog",
          ) ||
          ability.engine.hasAbilityHandler(
            state,
            activeRacerInstanceId,
            "skip_occupied_spaces",
          )
        : false,
      ...(barrierPosition === undefined ? {} : { barrierPosition }),
      ...(minimumPosition === undefined ? {} : { minimumPosition }),
      ...(stopBeforeFinish ? { stopBeforeFinish: true } : {}),
    },
    { track },
  );

  let resolvedState = result.state;
  if (ignoreTrackEffects) {
    resolvedState = {
      ...resolvedState,
      currentRace: {
        ...resolvedState.currentRace!,
        racers: resolvedState.currentRace!.racers.map((racer) =>
          racer.instanceId === activeRacerInstanceId
            ? {
                ...racer,
                temporaryData: {
                  ...racer.temporaryData,
                  ignoreTrackEffects: false,
                },
              }
            : racer,
        ),
      },
    };
  }
  if (ability && options) {
    const movementEvent = createAbilityEvent(
      resolvedState,
      "MAIN_MOVE_RESOLVED",
      {
        racerId: activeRacerInstanceId,
        amount,
        fromPosition: race.racers.find(
          (racer) => racer.instanceId === activeRacerInstanceId,
        )?.position,
        toPosition: resolvedState.currentRace?.racers.find(
          (racer) => racer.instanceId === activeRacerInstanceId,
        )?.position,
      },
      activeRacerInstanceId,
    );
    const resolution = ability.engine.processMovementResult(
      resolvedState,
      result,
      movementEvent,
      options,
    );
    resolvedState = resolution.state;
  }

  // The twist resolves after the triggering move (and its track effects) have
  // finished, so the post-move position is what the card sees. Every movement
  // recorded since the turn started counts, including ability-driven ones.
  const turnMovements = (
    resolvedState.currentRace?.movementHistory ?? []
  ).slice(race.movementHistory.length);
  resolvedState = maybeTriggerTwist(resolvedState, track, turnMovements, {
    movementEngine,
    random,
  });
  resolvedState = {
    ...resolvedState,
    random: { ...resolvedState.random, state: random.serialize() },
  };

  // Turn-scoped roll modifiers are single-use: the main move that just
  // resolved consumed them, so do not let them accumulate into later turns.
  const resolvedRace = resolvedState.currentRace;
  if (resolvedRace) {
    resolvedState = {
      ...resolvedState,
      currentRace: {
        ...resolvedRace,
        racers: resolvedRace.racers.map((racer) =>
          racer.instanceId === activeRacerInstanceId
            ? {
                ...racer,
                temporaryModifiers: racer.temporaryModifiers.filter(
                  (modifier) =>
                    modifier.expiresAt !== "END_OF_TURN" &&
                    modifier.expiresAt !== "AFTER_MAIN_MOVE",
                ),
              }
            : racer,
        ),
      },
    };
  }

  const activatedRacerIds = race.activatedRacerIds ?? [];
  const currentRace = resolvedState.currentRace!;
  const activeRacer = currentRace.racers.find(
    (racer) => racer.instanceId === activeRacerInstanceId,
  );

  let finalRace: RaceState = {
    ...currentRace,
    turnStage: "TURN_COMPLETE",
    mainMoveOverride: null,
    skipRoll: false,
    tripAfterMove: false,
    activatedRacerIds: activatedRacerIds.includes(activeRacerInstanceId)
      ? activatedRacerIds
      : [...activatedRacerIds, activeRacerInstanceId],
  };

  if (
    currentRace.tripAfterMove &&
    activeRacer &&
    !activeRacer.finished &&
    !activeRacer.eliminated
  ) {
    finalRace = {
      ...finalRace,
      racers: finalRace.racers.map((racer) =>
        racer.instanceId === activeRacerInstanceId ? applyTrip(racer) : racer,
      ),
    };
  }

  let nextState: GameState = { ...resolvedState, currentRace: finalRace };

  if (ability && options && finalRace.placements.length < 2) {
    const endPosition = finalRace.racers.find(
      (racer) => racer.instanceId === activeRacerInstanceId,
    )?.position;
    if (endPosition !== undefined) {
      const ended = ability.engine.processEvent(
        nextState,
        createAbilityEvent(
          nextState,
          "RACER_TURN_ENDED",
          {
            racerId: activeRacerInstanceId,
            startPosition: race.turnStartPosition ?? endPosition,
            endPosition,
            passedRacerIds: result.passedRacerIds,
          },
          activeRacerInstanceId,
        ),
        options,
      );
      nextState = {
        ...ended.state,
        currentRace: {
          ...ended.state.currentRace!,
          turnStage: "TURN_COMPLETE",
          turnStartPosition: null,
        },
      };
    }
  }

  if (nextState.currentRace!.placements.length >= 2) {
    nextState = transitionPhase(nextState, "RACE_COMPLETE");
  }

  return { ...result, state: nextState };
}

export function endTurn(state: GameState): GameState {
  assertSupportedTurnRules(state);
  const race = requireRace(state);
  if (state.phase !== "RACING" || race.turnStage !== "TURN_COMPLETE") {
    throw new Error("The current turn cannot be ended yet.");
  }

  if (race.placements.length >= 2) {
    return transitionPhase(state, "RACE_COMPLETE");
  }

  const currentPlayerId = state.currentTurnPlayerId;
  if (!currentPlayerId) {
    throw new Error("No current turn player.");
  }

  const activated = race.activatedRacerIds ?? [];
  const required = requiredActivations(state, race, currentPlayerId);
  const remaining = race.racers.filter(
    (racer) =>
      racer.ownerId === currentPlayerId &&
      !racer.eliminated &&
      !racer.finished &&
      !activated.includes(racer.instanceId),
  );

  if (activated.length < required && remaining.length > 0) {
    return {
      ...state,
      currentRace: {
        ...race,
        activeRacerInstanceId: null,
        turnStage: "AWAITING_ROLL",
        lastRoll: null,
      },
    };
  }

  // End-of-turn twist effects (Devourer movement, Chaos Wand) happen after the
  // player's whole turn has finished, including extra racer activations.
  const random = SeededRandomSource.fromSerialized(state.random.state);
  let turnEndState = state;
  if (race.twist) {
    turnEndState = resolveTurnEndTwist(turnEndState, random);
  }
  turnEndState = {
    ...turnEndState,
    random: { ...turnEndState.random, state: random.serialize() },
  };
  const raceBeforeModifierCleanup = requireRace(turnEndState);
  turnEndState = {
    ...turnEndState,
    currentRace: {
      ...raceBeforeModifierCleanup,
      racers: raceBeforeModifierCleanup.racers.map((racer) => ({
        ...racer,
        temporaryModifiers: racer.temporaryModifiers.filter(
          (modifier) => modifier.expiresAt !== "END_OF_TURN",
        ),
      })),
    },
  };
  const turnEndRace = requireRace(turnEndState);

  const turnsTakenByPlayerId = {
    ...turnEndRace.turnsTakenByPlayerId,
    [currentPlayerId]:
      (turnEndRace.turnsTakenByPlayerId?.[currentPlayerId] ?? 0) + 1,
  };
  const baseRace: RaceState = { ...turnEndRace, turnsTakenByPlayerId };

  if (turnEndRace.extraTurnPlayerId === currentPlayerId) {
    return beginPlayerTurn(
      { ...turnEndState, currentRace: baseRace },
      currentPlayerId,
      turnEndRace.currentTurnIndex,
    );
  }

  if (turnEndRace.nextPlayerIdOverride) {
    const overrideIndex = turnEndRace.turnOrder.indexOf(
      turnEndRace.nextPlayerIdOverride,
    );
    const overridePlayerId = turnEndRace.turnOrder[overrideIndex];
    if (
      overrideIndex >= 0 &&
      overridePlayerId !== undefined &&
      hasEligibleRacer(turnEndRace, overridePlayerId)
    ) {
      return beginPlayerTurn(
        { ...turnEndState, currentRace: baseRace },
        overridePlayerId,
        overrideIndex,
      );
    }
  }

  let nextIndex = findNextEligiblePlayerIndex(turnEndRace);
  if (nextIndex === null) {
    return transitionPhase(
      { ...turnEndState, currentRace: baseRace },
      "RACE_COMPLETE",
    );
  }

  // T-05 Chaos Wand: skip the rolled number of upcoming player turns.
  const skips = turnEndRace.twist?.skippedTurns ?? 0;
  for (let skipped = 0; skipped < skips; skipped += 1) {
    const candidate = findNextEligiblePlayerIndexFrom(turnEndRace, nextIndex);
    if (candidate === null) break;
    nextIndex = candidate;
  }

  const finalRace: RaceState =
    skips > 0 && baseRace.twist
      ? { ...baseRace, twist: { ...baseRace.twist, skippedTurns: 0 } }
      : baseRace;

  return beginPlayerTurn(
    { ...turnEndState, currentRace: finalRace },
    turnEndRace.turnOrder[nextIndex]!,
    nextIndex,
  );
}

function beginPlayerTurn(
  state: GameState,
  playerId: string,
  turnIndex: number,
): GameState {
  const race = requireRace(state);
  return {
    ...state,
    currentTurnPlayerId: playerId,
    currentRace: {
      ...race,
      currentTurnIndex: turnIndex,
      activeRacerInstanceId: null,
      turnStage: "AWAITING_ROLL",
      lastRoll: null,
      previousRoll: race.lastRoll ?? race.previousRoll ?? null,
      mainMoveOverride: null,
      skipRoll: false,
      tripAfterMove: false,
      extraTurnPlayerId: null,
      nextPlayerIdOverride: null,
      turnStartPosition: null,
      activatedRacerIds: [],
    },
  };
}

function hasEligibleRacer(race: RaceState, playerId: string): boolean {
  return race.racers.some(
    (racer) =>
      racer.ownerId === playerId && !racer.eliminated && !racer.finished,
  );
}

function abilityOptions(
  ability: TurnAbilityOptions,
  random: RandomSource,
): AbilityProcessOptions {
  return {
    track: ability.track,
    random,
    autoActivateOptional: ability.autoActivateOptional ?? false,
    decide: ability.decide ?? (() => false),
    ...(ability.suspendOnDecision === undefined
      ? {}
      : { suspendOnDecision: ability.suspendOnDecision }),
  };
}

function createAbilityEvent(
  state: GameState,
  type: string,
  data: Record<string, unknown>,
  actorRacerId?: string,
): AbilityEvent {
  return {
    id: `${state.id}:ability:${type}:${state.eventSequence}:${actorRacerId ?? "none"}`,
    type,
    data,
    ...(actorRacerId === undefined ? {} : { actorRacerId }),
    resolutionChainId: `${state.id}:turn:${state.currentRace?.raceNumber ?? 0}:${state.eventSequence}`,
  };
}

function fixedMainMoveRoll(state: GameState): number | undefined {
  const playerId = state.currentTurnPlayerId;
  if (!playerId) return undefined;
  return state.currentRace?.twist?.fixedRolls?.[playerId];
}

function requiredActivations(
  state: GameState,
  race: RaceState,
  playerId: string,
): number {
  let base: number;
  switch (state.settings.mode) {
    case "STANDARD":
      base = 1;
      break;
    case "THREE_PLAYER_DOUBLE":
      base = 2;
      break;
    case "TWO_PLAYER":
      base = (race.turnsTakenByPlayerId?.[playerId] ?? 0) === 0 ? 1 : 2;
      break;
  }
  // Burger & Pizza brings a second racer and activates both each turn.
  const burgerTwin = race.racers.some(
    (racer) =>
      racer.ownerId === playerId &&
      racer.temporaryData.burgerTwin === true &&
      !racer.eliminated &&
      !racer.finished,
  );
  return base + (burgerTwin ? 1 : 0);
}

function findActiveRacer(
  race: RaceState,
  playerId: string | null,
  activatedRacerIds: string[],
  racerInstanceId?: string,
): RacerState | undefined {
  if (!playerId) return undefined;
  if (racerInstanceId) {
    const selected = race.racers.find(
      (racer) => racer.instanceId === racerInstanceId,
    );
    if (!selected || selected.ownerId !== playerId) {
      throw new Error(
        "The selected racer is not controlled by the active player.",
      );
    }
    if (selected.eliminated || selected.finished) {
      throw new Error("The selected racer is no longer eligible to activate.");
    }
    if (activatedRacerIds.includes(racerInstanceId)) {
      throw new Error("That racer has already been activated this turn.");
    }
    return selected;
  }

  const eligible = race.racers.filter(
    (racer) =>
      racer.ownerId === playerId &&
      !racer.eliminated &&
      !racer.finished &&
      !activatedRacerIds.includes(racer.instanceId),
  );
  if (eligible.length > 1) {
    throw new Error("Select which racer to activate.");
  }
  return eligible[0];
}

function findNextEligiblePlayerIndex(race: RaceState): number | null {
  return findNextEligiblePlayerIndexFrom(race, race.currentTurnIndex);
}

function findNextEligiblePlayerIndexFrom(
  race: RaceState,
  fromIndex: number,
): number | null {
  for (let offset = 1; offset <= race.turnOrder.length; offset += 1) {
    const index = (fromIndex + offset) % race.turnOrder.length;
    const playerId = race.turnOrder[index]!;
    const hasEligibleRacer = race.racers.some(
      (racer) =>
        racer.ownerId === playerId && !racer.eliminated && !racer.finished,
    );
    if (hasEligibleRacer) return index;
  }
  return null;
}

function markActivated(state: GameState, racerInstanceId: string): GameState {
  const race = state.currentRace;
  if (!race) return state;
  const activated = race.activatedRacerIds ?? [];
  if (activated.includes(racerInstanceId)) return state;
  return {
    ...state,
    currentRace: {
      ...race,
      activatedRacerIds: [...activated, racerInstanceId],
    },
  };
}

function replaceRacer(
  race: RaceState,
  racer: RacerState,
  updates: Partial<RaceState>,
): RaceState {
  return {
    ...race,
    ...updates,
    racers: race.racers.map((candidate) =>
      candidate.instanceId === racer.instanceId ? racer : candidate,
    ),
  };
}

function requireRace(state: GameState): RaceState {
  if (!state.currentRace) {
    throw new Error("No active race.");
  }
  return state.currentRace;
}

function assertSupportedTurnRules(state: GameState): void {
  const supported: GameState["settings"]["mode"][] = [
    "STANDARD",
    "TWO_PLAYER",
    "THREE_PLAYER_DOUBLE",
  ];
  if (!supported.includes(state.settings.mode)) {
    throw new Error(`Unsupported game mode: ${state.settings.mode}`);
  }
}
