import type { TrackDefinition } from "@magical-athlete/game-data";
import type {
  AbilityTrigger,
  EffectLogEntry,
  GameState,
  PendingAction,
  RacerState,
} from "@magical-athlete/shared";
import { rollDie } from "../dice/dice";
import { SeededRandomSource, type RandomSource } from "../rng/random";
import { CentralMovementEngine } from "../movement/central-movement-engine";
import type { MovementEngine, MovementResult } from "../movement/types";
import { eliminateRacer } from "../state/elimination";
import { applyTrip } from "../state/trip";
import type {
  AbilityContext,
  AbilityEffect,
  AbilityEvent,
  AbilityHandler,
  AbilityRegistry,
  AbilityResolution,
} from "./types";

export type AbilityDecision =
  boolean | { activate: boolean; parameters?: Record<string, unknown> };

export interface AbilityProcessOptions {
  track: TrackDefinition;
  random: RandomSource;
  autoActivateOptional?: boolean;
  decide?: (
    trigger: AbilityTrigger,
    state: GameState,
  ) => AbilityDecision | undefined;
  /**
   * When true, an unanswered player decision interrupts resolution by throwing
   * AbilityDecisionRequiredError instead of silently declining it. Callers can
   * catch the error, collect the decision, and replay the action from a
   * checkpoint.
   */
  suspendOnDecision?: boolean;
}

interface QueuedTrigger {
  trigger: AbilityTrigger;
  event: AbilityEvent;
}

export class AbilityDecisionRequiredError extends Error {
  constructor(
    readonly pending: PendingAction,
    /**
     * State as it stood when resolution paused. Callers may surface this for
     * display so the player can see a roll or board change before deciding,
     * while still replaying the action from their own checkpoint.
     */
    readonly state?: GameState,
  ) {
    super(pending.prompt);
    this.name = "AbilityDecisionRequiredError";
  }
}

export class AbilityEngine {
  private readonly movementEngine: MovementEngine;

  constructor(
    private readonly registry: AbilityRegistry,
    movementEngine: MovementEngine = new CentralMovementEngine(),
  ) {
    this.movementEngine = movementEngine;
  }

  processEvent(
    initialState: GameState,
    initialEvent: AbilityEvent,
    options: AbilityProcessOptions,
  ): AbilityResolution {
    let state = initialState;
    const events: AbilityEvent[] = [initialEvent];
    const triggers: AbilityTrigger[] = [];
    const pendingActions: PendingAction[] = [];
    const seenFingerprints = new Set<string>();
    let loopDetected = false;
    let resolutions = 0;
    const maxResolutions = 1000;
    // A single ability owned by one racer should never activate dozens of times
    // while resolving one event. This bounds oscillation loops that never repeat
    // an exact state (for example, two racers pushing each other back and forth).
    const activationCounts = new Map<string, number>();
    const maxActivationsPerAbility = 16;

    // Copy-style abilities (Doppleganger, Imp) borrow another racer's ability
    // until the borrower's next turn starts. Clearing it before the new turn's
    // triggers are collected restores the racer's printed ability in time for
    // it to choose a new target.
    if (initialEvent.type === "RACER_TURN_STARTED") {
      const startedRacerId =
        typeof initialEvent.data.racerId === "string"
          ? initialEvent.data.racerId
          : initialEvent.actorRacerId;
      const startedRacer = state.currentRace?.racers.find(
        (racer) => racer.instanceId === startedRacerId,
      );
      if (
        startedRacer &&
        startedRacer.temporaryData.copyAbilitiesUntilTurnStart === true
      ) {
        state = {
          ...state,
          currentRace: {
            ...state.currentRace!,
            racers: state.currentRace!.racers.map((racer) =>
              racer.instanceId === startedRacerId
                ? {
                    ...racer,
                    activeAbilities: [],
                    temporaryData: {
                      ...racer.temporaryData,
                      copyAbilitiesUntilTurnStart: false,
                    },
                  }
                : racer,
            ),
          },
        };
      }

      // Medusa and Nike can make a racer lose its next turn. Resolve that
      // before any start-of-turn abilities so the skipped turn does not prompt
      // the player for unrelated choices.
      if (startedRacer?.temporaryData.skipNextTurn === true) {
        state = {
          ...state,
          currentRace: {
            ...state.currentRace!,
            turnStage: "TURN_COMPLETE",
            lastRoll: null,
            racers: state.currentRace!.racers.map((racer) =>
              racer.instanceId === startedRacerId
                ? {
                    ...racer,
                    temporaryData: {
                      ...racer.temporaryData,
                      skipNextTurn: false,
                    },
                  }
                : racer,
            ),
          },
        };
        return {
          state,
          events: [initialEvent],
          pendingActions: [],
          triggers: [],
          loopDetected: false,
        };
      }
    }

    const queue: QueuedTrigger[] = this.collectTriggers(
      state,
      initialEvent,
    ).map((trigger) => ({ trigger, event: initialEvent }));

    while (queue.length > 0) {
      if (++resolutions > maxResolutions) {
        loopDetected = true;
        break;
      }
      queue.sort(
        (left, right) =>
          this.priority(state, left.trigger) -
          this.priority(state, right.trigger),
      );
      const current = queue.shift()!;
      const fingerprint = this.fingerprint(
        state,
        current.trigger,
        current.event,
      );
      if (seenFingerprints.has(fingerprint)) {
        loopDetected = true;
        continue;
      }
      seenFingerprints.add(fingerprint);

      const definition = this.registry.get(current.trigger.abilityId);
      if (!definition) continue;
      const handler = this.registry.getHandler(definition.handler);
      if (!handler) continue;

      const owner = state.currentRace?.racers.find(
        (racer) => racer.instanceId === current.trigger.ownerRacerId,
      );
      if (!owner) continue;

      let trigger = current.trigger;
      if (trigger.optional && !options.autoActivateOptional) {
        // Only offer a decision when the ability could actually do something.
        // For example, the Alchemist only transmutes a roll of 1 or 2, so a
        // higher roll should not produce a pointless prompt.
        if (
          !this.optionalAbilityWouldAct(
            state,
            trigger,
            current.event,
            owner,
            handler,
            options,
          )
        ) {
          continue;
        }

        const decision = options.decide?.(trigger, state);
        if (decision === undefined && options.suspendOnDecision) {
          throw new AbilityDecisionRequiredError(
            this.createPendingAction(
              state,
              trigger,
              definition.name,
              current.event,
            ),
            state,
          );
        }
        if (
          decision === undefined ||
          decision === false ||
          (typeof decision === "object" && !decision.activate)
        ) {
          const pending = this.createPendingAction(
            state,
            trigger,
            definition.name,
            current.event,
          );
          pendingActions.push(pending);
          state = {
            ...state,
            pendingActions: [...state.pendingActions, pending],
          };
          continue;
        }
        if (typeof decision === "object" && decision.parameters) {
          trigger = {
            ...trigger,
            parameters: { ...trigger.parameters, ...decision.parameters },
          };
        }
      }

      // Mandatory abilities can also ask for a target. Their choice is stored
      // as the answer for this trigger, so merge those parameters on replay
      // even though no activation prompt was involved.
      if (!trigger.optional) {
        const decision = options.decide?.(trigger, state);
        if (
          decision !== undefined &&
          typeof decision === "object" &&
          decision.parameters
        ) {
          trigger = {
            ...trigger,
            parameters: { ...trigger.parameters, ...decision.parameters },
          };
        }
      }

      const abilityKey = `${trigger.abilityId}::${trigger.ownerRacerId}`;
      const activations = (activationCounts.get(abilityKey) ?? 0) + 1;
      activationCounts.set(abilityKey, activations);
      if (activations > maxActivationsPerAbility) {
        loopDetected = true;
        break;
      }

      let rolls = 0;
      const context: AbilityContext = {
        state,
        track: options.track,
        trigger,
        event: current.event,
        owner,
        random: {
          rollDie: (sides = 6) => {
            rolls += 1;
            return rollDie(options.random, sides).result;
          },
        },
        abilitiesForRacer: (racerId) =>
          this.registry.listByRacer(racerId).map((definition) => definition.id),
      };
      const effects = handler(context);
      if (rolls > 0) {
        state = {
          ...state,
          random: {
            ...state.random,
            state: options.random.serialize(),
            rollCount: state.random.rollCount + rolls,
          },
        };
      }

      if (trigger.optional && effects.length === 0) {
        continue;
      }

      triggers.push(trigger);
      for (const effect of effects) {
        const applied = this.applyEffect(
          state,
          effect,
          current.event,
          current.trigger,
          options,
        );
        state = applied.state;
        for (const emitted of applied.events) {
          events.push(emitted);
          queue.push(
            ...this.collectTriggers(state, emitted).map((next) => ({
              trigger: next,
              event: emitted,
            })),
          );
        }
      }

      const activated =
        effects.length > 0
          ? this.emitEvent(
              state,
              "ABILITY_ACTIVATED",
              current.event,
              {
                abilityId: definition.id,
                ownerRacerId: owner.instanceId,
                sourceAbilityId: definition.id,
                optional: definition.optional,
                activations: 1,
              },
              owner,
            )
          : null;
      if (activated) {
        state = activated.state;
        events.push(activated.event);
        queue.push(
          ...this.collectTriggers(state, activated.event).map((next) => ({
            trigger: next,
            event: activated.event,
          })),
        );
      }
    }

    return { state, events, pendingActions, triggers, loopDetected };
  }

  processMovementResult(
    initialState: GameState,
    result: MovementResult,
    parentEvent: AbilityEvent,
    options: AbilityProcessOptions,
  ): AbilityResolution {
    const movementEvents: AbilityEvent[] = [];
    let state = this.emitMovementEvents(
      initialState,
      result,
      parentEvent,
      movementEvents,
    );
    const resolution: AbilityResolution = {
      state,
      events: [...movementEvents],
      pendingActions: [],
      triggers: [],
      loopDetected: false,
    };

    for (const event of movementEvents) {
      const next = this.processEvent(state, event, options);
      state = next.state;
      resolution.events.push(...next.events);
      resolution.pendingActions.push(...next.pendingActions);
      resolution.triggers.push(...next.triggers);
      resolution.loopDetected ||= next.loopDetected;
    }

    resolution.state = state;
    return resolution;
  }

  getMainMoveModifier(
    state: GameState,
    racerInstanceId: string,
    options: AbilityProcessOptions,
  ): number {
    const race = state.currentRace;
    const target = race?.racers.find(
      (racer) => racer.instanceId === racerInstanceId,
    );
    if (!race || !target) return 0;
    if (
      this.hasAbilityHandler(state, racerInstanceId, "honey_badger_immune") ||
      this.hasAbilityHandler(state, racerInstanceId, "monk_immune")
    ) {
      return 0;
    }

    let total = 0;
    for (const racer of race.racers) {
      if (racer.eliminated || racer.finished) continue;
      for (const abilityId of this.getActiveAbilityIds(state, racer)) {
        const definition = this.registry.get(abilityId);
        if (!definition || definition.trigger !== "MAIN_MOVE_MODIFIER")
          continue;
        const handler = this.registry.getHandler(definition.handler);
        if (!handler) continue;

        const event: AbilityEvent = {
          id: `${state.id}:modifier-query:${racerInstanceId}`,
          type: "MAIN_MOVE_MODIFIER",
          data: { targetRacerId: racerInstanceId },
          resolutionChainId: `${state.id}:modifier-query`,
        };
        const trigger: AbilityTrigger = {
          id: `${event.id}:${definition.id}`,
          abilityId: definition.id,
          ownerRacerId: racer.instanceId,
          triggeringEvent: event.type,
          priority: 0,
          optional: false,
          parameters: { targetRacerId: racerInstanceId },
          resolutionChainId: event.resolutionChainId,
        };
        const effects = handler({
          state,
          track: options.track,
          trigger,
          event,
          owner: racer,
          random: {
            rollDie: (sides = 6) => rollDie(options.random, sides).result,
          },
          abilitiesForRacer: (racerId) =>
            this.registry
              .listByRacer(racerId)
              .map((definition) => definition.id),
        });
        for (const effect of effects) {
          if (
            effect.type === "MODIFY_MAIN_MOVE" &&
            effect.racerInstanceId === racerInstanceId
          ) {
            total += effect.amount;
          }
        }
      }
    }

    for (const modifier of target.temporaryModifiers) {
      if (modifier.appliesTo !== "MAIN_MOVE") continue;
      if (modifier.operation === "ADD") total += modifier.value;
      if (modifier.operation === "SUBTRACT") total -= modifier.value;
      if (modifier.operation === "SET") total = modifier.value;
    }

    return total;
  }

  getMainMoveAmount(
    state: GameState,
    racerInstanceId: string,
    baseRoll: number,
    options: AbilityProcessOptions,
  ): number {
    const amount = Math.max(
      0,
      baseRoll + this.getMainMoveModifier(state, racerInstanceId, options),
    );
    const racer = state.currentRace?.racers.find(
      (candidate) => candidate.instanceId === racerInstanceId,
    );
    // Lich makes racers that begin their turn on its space move at half rate.
    return racer?.temporaryData.lichHalfTurn === true
      ? Math.ceil(amount / 2)
      : amount;
  }

  getFinishRequirement(
    state: GameState,
    racerInstanceId: string,
  ): "NORMAL" | "EXACT" | "BOUNCE" {
    const race = state.currentRace;
    const movingRacer = race?.racers.find(
      (racer) => racer.instanceId === racerInstanceId,
    );
    if (!race || !movingRacer) return "NORMAL";

    for (const racer of race.racers) {
      if (racer.eliminated || racer.finished) continue;
      if (racer.ownerId === movingRacer.ownerId) continue;
      for (const abilityId of this.getActiveAbilityIds(state, racer)) {
        const definition = this.registry.get(abilityId);
        if (definition?.handler === "stickler_exact_finish") {
          return "EXACT";
        }
        if (definition?.handler === "cultist_exact_finish") {
          return "BOUNCE";
        }
      }
    }
    return "NORMAL";
  }

  hasAbilityHandler(
    state: GameState,
    racerInstanceId: string,
    handlerId: string,
  ): boolean {
    const racer = state.currentRace?.racers.find(
      (candidate) => candidate.instanceId === racerInstanceId,
    );
    if (!racer) return false;
    return this.getActiveAbilityIds(state, racer).some(
      (abilityId) => this.registry.get(abilityId)?.handler === handlerId,
    );
  }

  /** Nearest forward Argus-like barrier that the racer has not reached yet. */
  getMovementBarrier(
    state: GameState,
    racerInstanceId: string,
  ): number | undefined {
    const race = state.currentRace;
    const mover = race?.racers.find(
      (racer) => racer.instanceId === racerInstanceId,
    );
    if (!race || !mover) return undefined;
    const positions = race.racers
      .filter(
        (racer) =>
          racer.instanceId !== mover.instanceId &&
          !racer.eliminated &&
          !racer.finished &&
          racer.position > mover.position &&
          this.hasAbilityHandler(
            state,
            racer.instanceId,
            "argus_block_passing",
          ),
      )
      .map((racer) => racer.position);
    return positions.length === 0 ? undefined : Math.min(...positions);
  }

  /** Lowest position a racer may occupy, such as Atlas's starting space. */
  getMinimumPosition(
    state: GameState,
    racerInstanceId: string,
  ): number | undefined {
    const racer = state.currentRace?.racers.find(
      (candidate) => candidate.instanceId === racerInstanceId,
    );
    if (!racer) return undefined;
    return this.hasAbilityHandler(state, racer.instanceId, "atlas_floor")
      ? 22
      : undefined;
  }

  shouldStopBeforeFinish(state: GameState, racerInstanceId: string): boolean {
    const racer = state.currentRace?.racers.find(
      (candidate) => candidate.instanceId === racerInstanceId,
    );
    if (!racer) return false;
    if (racer.temporaryData.astronautNoPlace === true) return true;
    if (
      racer.temporaryData.mammothFirstFinish !== true &&
      this.hasAbilityHandler(state, racerInstanceId, "mammoth_double_finish")
    ) {
      return true;
    }
    return (
      racer.temporaryData.cthulhuExtraFinishDone !== true &&
      this.hasAbilityHandler(state, racerInstanceId, "cthulhu_extra_finish")
    );
  }

  private isImmuneToElimination(
    state: GameState,
    racerInstanceId: string,
  ): boolean {
    return (
      this.hasAbilityHandler(state, racerInstanceId, "armadillo_immune") ||
      this.hasAbilityHandler(state, racerInstanceId, "honey_badger_immune") ||
      this.hasAbilityHandler(state, racerInstanceId, "monk_immune")
    );
  }

  /** Graboid cannot be moved by another player's ability. */
  private isImmuneToForcedMovement(
    state: GameState,
    targetRacerInstanceId: string,
    trigger: AbilityTrigger,
  ): boolean {
    const race = state.currentRace;
    const target = race?.racers.find(
      (racer) => racer.instanceId === targetRacerInstanceId,
    );
    if (!target || target.temporaryData.immovable !== true) return false;
    if (target.instanceId === trigger.ownerRacerId) return false;
    const actor = race?.racers.find(
      (racer) => racer.instanceId === trigger.ownerRacerId,
    );
    return actor !== undefined && actor.ownerId !== target.ownerId;
  }

  private skipsOccupiedSpaces(
    state: GameState,
    racerInstanceId: string,
  ): boolean {
    return (
      this.hasAbilityHandler(state, racerInstanceId, "leaptoad_jumpfrog") ||
      this.hasAbilityHandler(state, racerInstanceId, "skip_occupied_spaces")
    );
  }

  /** A racer whose controller prevents other racers from being destroyed. */
  private findProtector(
    state: GameState,
  ): { racer: RacerState; advance: number } | undefined {
    const race = state.currentRace;
    if (!race) return undefined;
    for (const racer of race.racers) {
      if (racer.eliminated || racer.finished) continue;
      for (const abilityId of this.getActiveAbilityIds(state, racer)) {
        const handler = this.registry.get(abilityId)?.handler;
        if (handler === "doctor_protect") return { racer, advance: 7 };
        if (handler === "medic_protect") return { racer, advance: 5 };
      }
    }
    return undefined;
  }

  private collectTriggers(
    state: GameState,
    event: AbilityEvent,
  ): AbilityTrigger[] {
    const race = state.currentRace;
    if (!race) return [];

    const triggers: AbilityTrigger[] = [];
    for (const racer of race.racers) {
      if (racer.eliminated) continue;
      // A racer is marked finished before RACER_FINISHED is emitted, so that
      // event must still reach the racer's own "when you finish" abilities.
      const isOwnFinish =
        event.type === "RACER_FINISHED" &&
        event.data.racerId === racer.instanceId;
      if (racer.finished && !isOwnFinish) continue;
      for (const abilityId of this.getActiveAbilityIds(state, racer)) {
        const definition = this.registry.get(abilityId);
        if (!definition || definition.trigger !== event.type) continue;
        if (
          definition.actorOnly &&
          event.actorRacerId !== undefined &&
          event.actorRacerId !== racer.instanceId
        ) {
          continue;
        }
        if (
          definition.participantOnly &&
          !this.eventParticipantIds(event).includes(racer.instanceId)
        ) {
          continue;
        }
        triggers.push({
          id: `${event.id}:trigger:${racer.instanceId}:${abilityId}`,
          abilityId,
          ownerRacerId: racer.instanceId,
          triggeringEvent: event.type,
          priority: 0,
          optional: definition.optional,
          parameters: { ...definition.parameters },
          resolutionChainId: event.resolutionChainId,
          sourceEventId: event.id,
        });
      }
    }
    return triggers;
  }

  private eventParticipantIds(event: AbilityEvent): string[] {
    const ids = event.data.racerIds;
    return Array.isArray(ids)
      ? ids.filter((id): id is string => typeof id === "string")
      : [];
  }

  private getActiveAbilityIds(state: GameState, racer: RacerState): string[] {
    if (racer.temporaryData.abilitiesDisabled === true) {
      return [];
    }
    if (racer.activeAbilities.length > 0) {
      return racer.activeAbilities;
    }
    const own = this.registry.listByRacer(racer.racerId);
    if (own.some((definition) => definition.handler === "copy_lead_ability")) {
      return this.copycatAbilityIds(state, racer);
    }
    return own.map((definition) => definition.id);
  }

  private copycatAbilityIds(state: GameState, copycat: RacerState): string[] {
    const race = state.currentRace;
    if (!race) return [];

    const candidates = race.racers.filter(
      (racer) =>
        racer.instanceId !== copycat.instanceId &&
        racer.racerId !== "atlas" &&
        !racer.eliminated &&
        !racer.finished,
    );
    if (candidates.length === 0) return [];

    const leadPosition = Math.max(...candidates.map((racer) => racer.position));
    const leaders = candidates.filter(
      (racer) => racer.position === leadPosition,
    );
    const chosenId =
      typeof copycat.temporaryData.copycatLeaderInstanceId === "string"
        ? copycat.temporaryData.copycatLeaderInstanceId
        : undefined;
    const source =
      leaders.length === 1
        ? leaders[0]
        : leaders.find((racer) => racer.instanceId === chosenId);
    if (!source) return [];

    return this.registry
      .listByRacer(source.racerId)
      .filter(
        (definition) =>
          definition.handler !== "copy_lead_ability" &&
          definition.timing !== "before_race",
      )
      .map((definition) => definition.id);
  }

  private priority(state: GameState, trigger: AbilityTrigger): number {
    if (trigger.parameters.source === "TRACK") return 0;
    const race = state.currentRace;
    const owner = race?.racers.find(
      (racer) => racer.instanceId === trigger.ownerRacerId,
    );
    if (!race || !owner) return 99;
    if (owner.ownerId === state.currentTurnPlayerId) return 1;

    for (let offset = 1; offset <= race.turnOrder.length; offset += 1) {
      const index = (race.currentTurnIndex + offset) % race.turnOrder.length;
      if (race.turnOrder[index] === owner.ownerId) {
        return 2 + offset;
      }
    }
    return 99;
  }

  private fingerprint(
    state: GameState,
    trigger: AbilityTrigger,
    event: AbilityEvent,
  ): string {
    const racers = state.currentRace?.racers
      .map(
        (racer) =>
          `${racer.instanceId}@${racer.position}:${racer.tripped ? 1 : 0}${
            racer.eliminated ? 1 : 0
          }${racer.finished ? 1 : 0}`,
      )
      .join("|");
    const scores = state.players
      .map((player) => `${player.id}:${player.score}`)
      .join(",");
    return [
      trigger.abilityId,
      trigger.ownerRacerId,
      event.type,
      event.actorRacerId ?? "",
      JSON.stringify(event.data),
      racers,
      scores,
    ].join("::");
  }

  private applyEffect(
    state: GameState,
    effect: AbilityEffect,
    parentEvent: AbilityEvent,
    trigger: AbilityTrigger,
    options: AbilityProcessOptions,
  ): { state: GameState; events: AbilityEvent[] } {
    const events: AbilityEvent[] = [];
    let nextState = state;

    switch (effect.type) {
      case "MOVE_RACER": {
        if (
          this.isImmuneToForcedMovement(
            nextState,
            effect.racerInstanceId,
            trigger,
          )
        ) {
          break;
        }
        const minimumPosition = this.getMinimumPosition(
          nextState,
          effect.racerInstanceId,
        );
        const result = this.movementEngine.move(
          nextState,
          {
            racerInstanceId: effect.racerInstanceId,
            amount: effect.amount,
            movementType: effect.movementType,
            countsAsMove: effect.countsAsMove ?? true,
            countsForPassing: effect.countsForPassing ?? true,
            triggersOnStop: effect.triggersOnStop ?? true,
            sourceAbilityId: effect.sourceAbilityId,
            resolutionChainId: parentEvent.resolutionChainId,
            finishRequirement: this.getFinishRequirement(
              nextState,
              effect.racerInstanceId,
            ),
            skipOccupiedSpaces: this.skipsOccupiedSpaces(
              nextState,
              effect.racerInstanceId,
            ),
            ...(effect.barrierPosition === undefined
              ? {}
              : { barrierPosition: effect.barrierPosition }),
            ...(minimumPosition === undefined ? {} : { minimumPosition }),
            ...(this.shouldStopBeforeFinish(nextState, effect.racerInstanceId)
              ? { stopBeforeFinish: true }
              : {}),
          },
          { track: options.track },
        );
        nextState = result.state;
        nextState = this.emitMovementEvents(
          nextState,
          result,
          parentEvent,
          events,
        );
        break;
      }
      case "WARP_RACER": {
        if (
          this.isImmuneToForcedMovement(
            nextState,
            effect.racerInstanceId,
            trigger,
          )
        ) {
          break;
        }
        const minimumPosition = this.getMinimumPosition(
          nextState,
          effect.racerInstanceId,
        );
        const result = this.movementEngine.warp(
          nextState,
          {
            racerInstanceId: effect.racerInstanceId,
            toPosition: effect.toPosition,
            sourceAbilityId: effect.sourceAbilityId,
            resolutionChainId: parentEvent.resolutionChainId,
            triggersOnStop: effect.triggersOnStop ?? true,
            ...(minimumPosition === undefined ? {} : { minimumPosition }),
          },
          { track: options.track },
        );
        nextState = result.state;
        nextState = this.emitMovementEvents(
          nextState,
          result,
          parentEvent,
          events,
        );
        break;
      }
      case "SWAP_RACERS": {
        if (
          this.isImmuneToForcedMovement(
            nextState,
            effect.firstRacerInstanceId,
            trigger,
          ) ||
          this.isImmuneToForcedMovement(
            nextState,
            effect.secondRacerInstanceId,
            trigger,
          )
        ) {
          break;
        }
        const result = this.movementEngine.swap(
          nextState,
          {
            firstRacerInstanceId: effect.firstRacerInstanceId,
            secondRacerInstanceId: effect.secondRacerInstanceId,
            sourceAbilityId: effect.sourceAbilityId,
            resolutionChainId: parentEvent.resolutionChainId,
          },
          { track: options.track },
        );
        nextState = result.state;
        nextState = this.emitMovementEvents(
          nextState,
          result,
          parentEvent,
          events,
        );
        break;
      }
      case "TRIP_RACER": {
        const race = nextState.currentRace;
        const racer = race?.racers.find(
          (candidate) => candidate.instanceId === effect.racerInstanceId,
        );
        if (
          racer &&
          this.hasAbilityHandler(nextState, racer.instanceId, "monk_immune")
        ) {
          break;
        }
        if (race && racer) {
          const tripped = applyTrip(racer);
          if (tripped === racer) break;
          nextState = {
            ...nextState,
            currentRace: {
              ...race,
              racers: race.racers.map((candidate) =>
                candidate.instanceId === tripped.instanceId
                  ? tripped
                  : candidate,
              ),
            },
          };
          const emitted = this.emitEvent(
            nextState,
            "RACER_TRIPPED",
            parentEvent,
            {
              racerId: tripped.instanceId,
              sourceAbilityId: effect.sourceAbilityId,
              sourceRacerId: trigger.ownerRacerId,
            },
            tripped,
          );
          nextState = emitted.state;
          events.push(emitted.event);
        }
        break;
      }
      case "CLEAR_TRIP": {
        const race = nextState.currentRace;
        const racer = race?.racers.find(
          (candidate) => candidate.instanceId === effect.racerInstanceId,
        );
        if (race && racer && racer.tripped) {
          nextState = {
            ...nextState,
            currentRace: {
              ...race,
              racers: race.racers.map((candidate) =>
                candidate.instanceId === racer.instanceId
                  ? { ...candidate, tripped: false }
                  : candidate,
              ),
            },
          };
        }
        break;
      }
      case "ELIMINATE_RACER": {
        const race = nextState.currentRace;
        const racer = race?.racers.find(
          (candidate) => candidate.instanceId === effect.racerInstanceId,
        );
        const selfProtected =
          racer !== undefined &&
          this.isImmuneToElimination(nextState, racer.instanceId);
        const protector = selfProtected
          ? undefined
          : this.findProtector(nextState);
        if (racer && protector) {
          /* Doctor advances 7 and Medic advances 5 when preventing destruction. */
          const prevented: AbilityEffect = {
            type: "MOVE_RACER",
            racerInstanceId: protector.racer.instanceId,
            amount: protector.advance,
            movementType: "POWER_MOVE",
            sourceAbilityId: effect.sourceAbilityId,
            countsAsMove: true,
            countsForPassing: true,
            triggersOnStop: true,
          };
          const applied = this.applyEffect(
            nextState,
            prevented,
            parentEvent,
            trigger,
            options,
          );
          nextState = applied.state;
          events.push(...applied.events);
          break;
        }
        if (race && racer && !selfProtected) {
          const eliminated = eliminateRacer(racer);
          nextState = {
            ...nextState,
            currentRace: {
              ...race,
              racers: race.racers.map((candidate) =>
                candidate.instanceId === eliminated.instanceId
                  ? eliminated
                  : candidate,
              ),
              eliminationOrder: [
                ...(race.eliminationOrder ?? []),
                eliminated.instanceId,
              ],
            },
          };
          const emitted = this.emitEvent(
            nextState,
            "RACER_ELIMINATED",
            parentEvent,
            {
              racerId: eliminated.instanceId,
              sourceAbilityId: effect.sourceAbilityId,
              sourceRacerId: trigger.ownerRacerId,
            },
            eliminated,
          );
          nextState = emitted.state;
          events.push(emitted.event);
        }
        break;
      }
      case "AWARD_POINTS":
      case "REMOVE_POINTS": {
        const direction = effect.type === "AWARD_POINTS" ? 1 : -1;
        nextState = {
          ...nextState,
          players: nextState.players.map((player) =>
            player.id === effect.playerId
              ? {
                  ...player,
                  score:
                    direction === 1
                      ? player.score + effect.points
                      : Math.max(0, player.score - effect.points),
                }
              : player,
          ),
        };
        break;
      }
      case "MODIFY_MAIN_MOVE": {
        const race = nextState.currentRace;
        const racer = race?.racers.find(
          (candidate) => candidate.instanceId === effect.racerInstanceId,
        );
        if (race && racer) {
          const modifier = {
            id: `${effect.sourceAbilityId}:${racer.instanceId}:${racer.temporaryModifiers.length}`,
            sourceAbilityId: effect.sourceAbilityId,
            operation: "ADD" as const,
            value: effect.amount,
            appliesTo: "MAIN_MOVE" as const,
            ...(effect.duration === "PERMANENT"
              ? {}
              : {
                  expiresAt:
                    effect.duration === "TURN"
                      ? ("END_OF_TURN" as const)
                      : ("END_OF_RACE" as const),
                }),
          };
          nextState = {
            ...nextState,
            currentRace: {
              ...race,
              racers: race.racers.map((candidate) =>
                candidate.instanceId === racer.instanceId
                  ? {
                      ...candidate,
                      temporaryModifiers: [
                        ...candidate.temporaryModifiers,
                        modifier,
                      ],
                    }
                  : candidate,
              ),
            },
          };
        }
        break;
      }
      case "SET_MAIN_MOVE_AMOUNT": {
        if (nextState.currentRace) {
          nextState = {
            ...nextState,
            currentRace: {
              ...nextState.currentRace,
              mainMoveOverride: effect.amount,
            },
          };
        }
        break;
      }
      case "SKIP_MAIN_MOVE": {
        if (nextState.currentRace) {
          nextState = {
            ...nextState,
            currentRace: {
              ...nextState.currentRace,
              turnStage: "TURN_COMPLETE",
            },
          };
        }
        break;
      }
      case "SKIP_ROLL": {
        if (nextState.currentRace) {
          nextState = {
            ...nextState,
            currentRace: { ...nextState.currentRace, skipRoll: true },
          };
        }
        break;
      }
      case "SET_TRIP_AFTER_MOVE": {
        if (nextState.currentRace) {
          nextState = {
            ...nextState,
            currentRace: { ...nextState.currentRace, tripAfterMove: true },
          };
        }
        break;
      }
      case "SET_TEMPORARY_DATA": {
        const race = nextState.currentRace;
        if (race) {
          nextState = {
            ...nextState,
            currentRace: {
              ...race,
              racers: race.racers.map((racer) =>
                racer.instanceId === effect.racerInstanceId
                  ? {
                      ...racer,
                      temporaryData: {
                        ...racer.temporaryData,
                        [effect.key]: effect.value,
                      },
                    }
                  : racer,
              ),
            },
          };
        }
        break;
      }
      case "REQUEST_DECISION": {
        const decision = decisionParameter(effect.continuation);
        const parameterName = effect.parameterName ?? decision?.parameterName;
        const valueType = effect.valueType ?? decision?.valueType;
        const roll = parentEvent.data.roll;
        const pending: PendingAction = {
          id: `${parentEvent.id}:decision:${effect.sourceAbilityId}`,
          type: effect.continuation ?? "ABILITY_DECISION",
          playerId: effect.playerId,
          optional: true,
          abilityId: effect.sourceAbilityId,
          prompt: effect.prompt,
          parameters: {
            options: effect.options,
            triggerId: trigger.id,
            kind: "ABILITY_CHOICE",
            ...(typeof roll === "number" ? { roll } : {}),
            ...(parameterName === undefined
              ? {}
              : { parameterName, valueType: valueType ?? "string" }),
          },
        };
        if (options.suspendOnDecision) {
          throw new AbilityDecisionRequiredError(pending, nextState);
        }
        nextState = {
          ...nextState,
          pendingActions: [...nextState.pendingActions, pending],
        };
        break;
      }
      case "PLACE_COUNTER": {
        const race = nextState.currentRace;
        if (race) {
          const counters = race.boardCounters ?? [];
          const counter = {
            id: `${race.raceNumber}:${effect.kind}:${nextState.eventSequence}:${counters.length}`,
            kind: effect.kind,
            position: effect.position,
            ...(effect.ownerId === undefined
              ? {}
              : { ownerId: effect.ownerId }),
            ...(effect.ownerRacerId === undefined
              ? {}
              : { ownerRacerId: effect.ownerRacerId }),
            ...(effect.data === undefined ? {} : { data: effect.data }),
          };
          nextState = {
            ...nextState,
            currentRace: {
              ...race,
              boardCounters: [...counters, counter],
            },
          };
        }
        break;
      }
      case "REMOVE_COUNTER": {
        const race = nextState.currentRace;
        if (race) {
          const counters = race.boardCounters ?? [];
          const index = counters.findIndex(
            (counter) =>
              (effect.counterId !== undefined &&
                counter.id === effect.counterId) ||
              (effect.kind !== undefined &&
                counter.kind === effect.kind &&
                (effect.position === undefined ||
                  counter.position === effect.position)),
          );
          if (index >= 0) {
            nextState = {
              ...nextState,
              currentRace: {
                ...race,
                boardCounters: counters.filter(
                  (_, counterIndex) => counterIndex !== index,
                ),
              },
            };
          }
        }
        break;
      }
      case "MOVE_COUNTER": {
        const race = nextState.currentRace;
        if (race) {
          nextState = {
            ...nextState,
            currentRace: {
              ...race,
              boardCounters: (race.boardCounters ?? []).map((counter) =>
                counter.id === effect.counterId
                  ? {
                      ...counter,
                      position: Math.max(0, counter.position + effect.amount),
                    }
                  : counter,
              ),
            },
          };
        }
        break;
      }
      case "ROTATE_RACER_OWNERS": {
        const race = nextState.currentRace;
        if (race) {
          const order = race.turnOrder;
          const nextOwner = new Map(
            order.map((playerId, index) => [
              playerId,
              order[(index + 1) % order.length]!,
            ]),
          );
          nextState = {
            ...nextState,
            currentRace: {
              ...race,
              racers: race.racers.map((racer) => ({
                ...racer,
                ownerId: nextOwner.get(racer.ownerId) ?? racer.ownerId,
              })),
            },
          };
        }
        break;
      }
      case "SWAP_RACER_OWNERS": {
        const race = nextState.currentRace;
        const first = race?.racers.find(
          (racer) => racer.instanceId === effect.firstRacerInstanceId,
        );
        const second = race?.racers.find(
          (racer) => racer.instanceId === effect.secondRacerInstanceId,
        );
        if (race && first && second) {
          nextState = {
            ...nextState,
            currentRace: {
              ...race,
              racers: race.racers.map((racer) => {
                if (racer.instanceId === first.instanceId) {
                  return { ...racer, ownerId: second.ownerId };
                }
                if (racer.instanceId === second.instanceId) {
                  return { ...racer, ownerId: first.ownerId };
                }
                return racer;
              }),
            },
          };
        }
        break;
      }
      case "ADJUST_PLAYER_COUNTER": {
        nextState = {
          ...nextState,
          players: nextState.players.map((player) =>
            player.id === effect.playerId
              ? {
                  ...player,
                  counters: {
                    ...(player.counters ?? {}),
                    [effect.key]: Math.max(
                      0,
                      (player.counters?.[effect.key] ?? 0) + effect.amount,
                    ),
                  },
                }
              : player,
          ),
        };
        break;
      }
      case "SET_ACTIVE_ABILITIES": {
        const race = nextState.currentRace;
        if (race) {
          nextState = {
            ...nextState,
            currentRace: {
              ...race,
              racers: race.racers.map((racer) =>
                racer.instanceId === effect.racerInstanceId
                  ? { ...racer, activeAbilities: [...effect.abilityIds] }
                  : racer,
              ),
            },
          };
        }
        break;
      }
      case "GRANT_EXTRA_TURN": {
        if (nextState.currentRace) {
          nextState = {
            ...nextState,
            currentRace: {
              ...nextState.currentRace,
              extraTurnPlayerId: effect.playerId,
            },
          };
        }
        break;
      }
      case "SET_NEXT_PLAYER": {
        if (nextState.currentRace) {
          nextState = {
            ...nextState,
            currentRace: {
              ...nextState.currentRace,
              nextPlayerIdOverride: effect.playerId,
            },
          };
        }
        break;
      }
      case "VOID_FINISH": {
        const race = nextState.currentRace;
        const racer = race?.racers.find(
          (candidate) => candidate.instanceId === effect.racerInstanceId,
        );
        if (!race || !racer) break;
        const toPosition =
          effect.toPosition ??
          Math.max(0, options.track.finishPosition - 1);
        nextState = {
          ...nextState,
          currentRace: {
            ...race,
            placements: race.placements.filter(
              (placement) => placement.racerInstanceId !== effect.racerInstanceId,
            ),
            racers: race.racers.map((candidate) => {
              if (candidate.instanceId !== effect.racerInstanceId) {
                return candidate;
              }
              const { finishPosition: _voidedFinish, ...rest } = candidate;
              return {
                ...rest,
                finished: false,
                eliminated: effect.eliminate === true,
                position: toPosition,
              };
            }),
          },
        };
        break;
      }
      case "END_RACE": {
        const race = nextState.currentRace;
        if (!race) {
          nextState = { ...nextState, phase: "RACE_COMPLETE" };
          break;
        }

        let placements = [...race.placements];
        let racers = [...race.racers];
        const place = (racerInstanceId: string) => {
          const racer = racers.find(
            (candidate) => candidate.instanceId === racerInstanceId,
          );
          if (!racer) return;
          const position = placements.length + 1;
          placements = [
            ...placements,
            {
              racerInstanceId,
              playerId: racer.ownerId,
              position,
              pointsAwarded: nextState.settings.scoringTable[position - 1] ?? 0,
            },
          ];
          racers = racers.map((candidate) =>
            candidate.instanceId === racerInstanceId
              ? { ...candidate, finished: true, finishPosition: position }
              : candidate,
          );
        };

        const winner = effect.winnerRacerInstanceId;
        const second = effect.secondRacerInstanceId;
        if (winner && !placements.some((p) => p.racerInstanceId === winner)) {
          place(winner);
        }
        if (
          second &&
          (second === winner ||
            !placements.some((p) => p.racerInstanceId === second))
        ) {
          place(second);
        }

        nextState = {
          ...nextState,
          phase: "RACE_COMPLETE",
          currentRace: { ...race, placements, racers },
        };
        break;
      }
    }

    return { state: nextState, events };
  }

  private emitMovementEvents(
    state: GameState,
    result: MovementResult,
    parentEvent: AbilityEvent,
    events: AbilityEvent[],
  ): GameState {
    for (const movement of result.movements) {
      if (
        movement.movementType === "WARP" ||
        movement.movementType === "SWAP"
      ) {
        const warped = this.emitEvent(
          state,
          "RACER_WARPED",
          parentEvent,
          {
            racerId: movement.racerInstanceId,
            fromPosition: movement.fromPosition,
            toPosition: movement.toPosition,
            movementType: movement.movementType,
          },
          state.currentRace?.racers.find(
            (racer) => racer.instanceId === movement.racerInstanceId,
          ),
        );
        state = warped.state;
        events.push(warped.event);
      } else if (movement.countsAsMove) {
        const moved = this.emitEvent(
          state,
          "RACER_MOVED",
          parentEvent,
          {
            racerId: movement.racerInstanceId,
            fromPosition: movement.fromPosition,
            toPosition: movement.toPosition,
            movementType: movement.movementType,
            countsAsMove: movement.countsAsMove,
            sourceAbilityId: movement.sourceAbilityId,
          },
          state.currentRace?.racers.find(
            (racer) => racer.instanceId === movement.racerInstanceId,
          ),
        );
        state = moved.state;
        events.push(moved.event);
      }

      if (movement.countsForPassing) {
        for (const passedRacerId of result.passedRacerIds) {
          const passed = this.emitEvent(
            state,
            "RACER_PASSED",
            parentEvent,
            { racerId: movement.racerInstanceId, passedRacerId },
            state.currentRace?.racers.find(
              (racer) => racer.instanceId === movement.racerInstanceId,
            ),
          );
          state = passed.state;
          events.push(passed.event);
        }
      }
    }

    const movedRacerId = result.movements[0]?.racerInstanceId;
    const movedRacer = state.currentRace?.racers.find(
      (racer) => racer.instanceId === movedRacerId,
    );
    if (movedRacer && result.skippedRacerIds.length > 0) {
      const jumped = this.getActiveAbilityIds(state, movedRacer)
        .map((abilityId) => this.registry.get(abilityId))
        .find((definition) => definition?.handler === "leaptoad_jumpfrog");
      if (jumped) {
        for (const skippedRacerId of result.skippedRacerIds) {
          const emitted = this.emitEvent(
            state,
            "ABILITY_ACTIVATED",
            parentEvent,
            {
              abilityId: jumped.id,
              ownerRacerId: movedRacer.instanceId,
              skippedRacerId,
              activations: 1,
            },
            movedRacer,
          );
          state = emitted.state;
          events.push(emitted.event);
        }
      }
    }

    const seenStops = new Set<string>();
    for (const stoppedRacerId of result.stoppedRacerIds) {
      const stoppedRacer = state.currentRace?.racers.find(
        (racer) => racer.instanceId === stoppedRacerId,
      );
      if (!stoppedRacer) continue;
      // Chained movements (for example a main move onto an arrow) can report
      // the same racer stopping more than once at the same final position.
      // Emit the stop/share event once so stop-triggered abilities do not
      // resolve twice for one arrival.
      const stopKey = `${stoppedRacerId}@${stoppedRacer.position}`;
      if (seenStops.has(stopKey)) continue;
      seenStops.add(stopKey);
      const sharedWithRacerIds = this.sharingRacers(state, stoppedRacerId);
      const stopped = this.emitEvent(
        state,
        "RACER_STOPPED",
        parentEvent,
        {
          racerId: stoppedRacerId,
          position: stoppedRacer.position,
          sharedWithRacerIds,
        },
        stoppedRacer,
      );
      state = stopped.state;
      events.push(stopped.event);

      if (sharedWithRacerIds.length > 0) {
        const shared = this.emitEvent(
          state,
          "RACERS_SHARE_SPACE",
          parentEvent,
          {
            racerIds: [stoppedRacerId, ...sharedWithRacerIds],
            position: stoppedRacer.position,
          },
          stoppedRacer,
        );
        state = shared.state;
        events.push(shared.event);
      }

      if (
        stoppedRacer.position > 0 &&
        stoppedRacer.position % 5 === 0 &&
        !this.hasAbilityHandler(state, stoppedRacerId, "roc_untouchable")
      ) {
        const marked = this.emitEvent(
          state,
          "MARKED_SPACE",
          parentEvent,
          {
            racerId: stoppedRacerId,
            position: stoppedRacer.position,
            sharedWithRacerIds,
          },
          stoppedRacer,
        );
        state = marked.state;
        events.push(marked.event);
      }
    }

    for (const finishedRacerId of result.finishedRacerIds) {
      const finished = this.emitEvent(
        state,
        "RACER_FINISHED",
        parentEvent,
        { racerId: finishedRacerId },
        state.currentRace?.racers.find(
          (racer) => racer.instanceId === finishedRacerId,
        ),
      );
      state = finished.state;
      events.push(finished.event);
    }

    return state;
  }

  private sharingRacers(state: GameState, racerInstanceId: string): string[] {
    const race = state.currentRace;
    const racer = race?.racers.find(
      (candidate) => candidate.instanceId === racerInstanceId,
    );
    if (!race || !racer) return [];
    if (
      this.hasAbilityHandler(state, racerInstanceId, "honey_badger_immune") ||
      this.hasAbilityHandler(state, racerInstanceId, "monk_immune") ||
      this.hasAbilityHandler(state, racerInstanceId, "roc_untouchable")
    ) {
      return [];
    }
    return race.racers
      .filter(
        (candidate) =>
          candidate.instanceId !== racerInstanceId &&
          !candidate.eliminated &&
          !candidate.finished &&
          candidate.position === racer.position &&
          !this.hasAbilityHandler(
            state,
            candidate.instanceId,
            "honey_badger_immune",
          ) &&
          !this.hasAbilityHandler(state, candidate.instanceId, "monk_immune") &&
          !this.hasAbilityHandler(
            state,
            candidate.instanceId,
            "roc_untouchable",
          ),
      )
      .map((candidate) => candidate.instanceId);
  }

  /**
   * Runs an optional ability's handler against a throwaway copy of the random
   * source to decide whether offering the decision would accomplish anything.
   * Handlers are pure and return structured effects, so this probe has no side
   * effects on the game or the authoritative random stream.
   */
  private optionalAbilityWouldAct(
    state: GameState,
    trigger: AbilityTrigger,
    event: AbilityEvent,
    owner: RacerState,
    handler: AbilityHandler,
    options: AbilityProcessOptions,
  ): boolean {
    const probeRandom = SeededRandomSource.fromSerialized(
      options.random.serialize(),
    );
    const effects = handler({
      state,
      track: options.track,
      trigger,
      event,
      owner,
      random: {
        rollDie: (sides = 6) => rollDie(probeRandom, sides).result,
      },
      abilitiesForRacer: (racerId) =>
        this.registry.listByRacer(racerId).map((definition) => definition.id),
    });
    return effects.length > 0;
  }

  private createPendingAction(
    state: GameState,
    trigger: AbilityTrigger,
    abilityName: string,
    event?: AbilityEvent,
  ): PendingAction {
    const roll = event?.data.roll;
    return {
      id: `${trigger.id}:decision`,
      type: "ABILITY_DECISION",
      playerId:
        state.currentRace?.racers.find(
          (racer) => racer.instanceId === trigger.ownerRacerId,
        )?.ownerId ?? "",
      optional: true,
      abilityId: trigger.abilityId,
      prompt: `Activate ${abilityName}?`,
      parameters: {
        triggerId: trigger.id,
        kind: "ABILITY_ACTIVATION",
        ...(typeof roll === "number" ? { roll } : {}),
      },
    };
  }

  private emitEvent(
    state: GameState,
    type: string,
    parentEvent: AbilityEvent,
    data: Record<string, unknown>,
    actor?: RacerState,
  ): { state: GameState; event: AbilityEvent } {
    const sequence = state.eventSequence + 1;
    const event: AbilityEvent = {
      id: `${state.id}:event:${sequence}`,
      type,
      data,
      resolutionChainId: parentEvent.resolutionChainId,
      ...(actor === undefined
        ? {}
        : { actorRacerId: actor.instanceId, actorPlayerId: actor.ownerId }),
    };
    const race = state.currentRace;
    const entry: EffectLogEntry = {
      sequence,
      type,
      data,
      ...(actor === undefined
        ? {}
        : { actorRacerId: actor.instanceId, actorPlayerId: actor.ownerId }),
    };
    return {
      state: {
        ...state,
        eventSequence: sequence,
        ...(race
          ? {
              currentRace: {
                ...race,
                effectLog: appendEffectLog(race.effectLog, entry),
              },
            }
          : {}),
      },
      event,
    };
  }
}

/** Kicks old entries so a long game does not grow the payload without bound. */
const MAX_EFFECT_LOG_ENTRIES = 150;

function appendEffectLog(
  existing: EffectLogEntry[] | undefined,
  entry: EffectLogEntry,
): EffectLogEntry[] {
  const next = [...(existing ?? []), entry];
  return next.length > MAX_EFFECT_LOG_ENTRIES
    ? next.slice(next.length - MAX_EFFECT_LOG_ENTRIES)
    : next;
}

function decisionParameter(
  continuation: string | undefined,
): Record<string, unknown> | undefined {
  switch (continuation) {
    case "HYPNOTIST_TARGET":
    case "FLIP_FLOP_TARGET":
    case "COPYCAT_LEADER":
      return { parameterName: "targetRacerId", valueType: "string" };
    case "THIRD_WHEEL_TARGET":
      return { parameterName: "targetPosition", valueType: "number" };
    case "GENIUS_PREDICTION":
      return { parameterName: "prediction", valueType: "number" };
    case "EGG_SCRAMBLE":
    case "TWIN_DOUBLE_DIP":
      return { parameterName: "chosenRacerId", valueType: "string" };
    case "MASTERMIND_PREDICTION":
      return { parameterName: "prediction", valueType: "string" };
    case "CHEETAH_SET_NUMBER":
      return { parameterName: "chosenNumber", valueType: "number" };
    case "CHEETAH_GUESS":
      return { parameterName: "guess", valueType: "number" };
    case "MAGICAL_ATHLETE_FLEX":
      return { parameterName: "chosenResult", valueType: "number" };
    case "SOULMATE_PICK":
    case "UNDERSTUDY_PICK":
    case "MUSH_PICK":
      return { parameterName: "targetRacerId", valueType: "string" };
    case "HOSE_TARGET":
      return { parameterName: "hoseTarget", valueType: "string" };
    case "MR_DICE_GUY_PICK":
      return { parameterName: "chosenNumber", valueType: "number" };
    case "DANCING_HUT_GUESS":
      return { parameterName: "guess", valueType: "number" };
    default:
      return undefined;
  }
}
