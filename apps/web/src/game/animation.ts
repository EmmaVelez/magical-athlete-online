import type { EffectLogEntry, MovementEvent } from "@magical-athlete/shared";
import { abilityName, racerName, titleCase } from "./display";

export type AlertTone =
  | "ability"
  | "arrow"
  | "rock"
  | "star"
  | "trip"
  | "finish"
  | "warp"
  | "eliminated";

export interface EffectAlert {
  tone: AlertTone;
  title: string;
  detail: string;
  racerInstanceId?: string;
}

/** Highest sequence already processed, used to diff the persistent effect log. */
export function lastEffectSequence(log: EffectLogEntry[] | undefined): number {
  if (!log || log.length === 0) return 0;
  return log[log.length - 1]!.sequence;
}

/**
 * Explains a movement before its spaces are stepped. Arrows and ability-driven
 * moves are the moments the board is about to jump, so the player is told why.
 */
export function movementAlert(
  movement: MovementEvent,
  racer: { instanceId: string; racerId: string }
): EffectAlert | null {
  const name = racerName(racer.racerId);
  if (movement.movementType === "TRACK_MOVE") {
    return {
      tone: "arrow",
      title: "Arrow",
      detail: `${name} follows an arrow from space ${movement.fromPosition} to ${movement.toPosition}.`,
      racerInstanceId: racer.instanceId
    };
  }
  if (movement.sourceAbilityId) {
    const ability = abilityName(movement.sourceAbilityId);
    return {
      tone: "ability",
      title: ability,
      detail: `${name} is moved by ${ability} (${movement.fromPosition} → ${movement.toPosition}).`,
      racerInstanceId: racer.instanceId
    };
  }
  if (movement.movementType !== "MAIN_MOVE") {
    return {
      tone: "warp",
      title: titleCase(movement.movementType),
      detail: `${name} moves from space ${movement.fromPosition} to space ${movement.toPosition}.`,
      racerInstanceId: racer.instanceId
    };
  }
  return null;
}

export interface ArrivalAlertInput {
  racer: { instanceId: string; racerId: string; ownerId: string };
  position: number;
  space: { type: string; label?: string } | undefined;
  finished: boolean;
  previouslyFinished: boolean;
  tripped: boolean;
  previouslyTripped: boolean;
  eliminated: boolean;
  previouslyEliminated: boolean;
  ownerName: string;
  gainedChip: boolean;
  effectLog: EffectLogEntry[];
  racerNameForInstance?: (instanceId: string) => string | undefined;
}

/**
 * Explains what changed when a racer stops: a trip (including the ability that
 * caused it), a star chip, elimination, or crossing the finish line.
 */
export function arrivalAlert(input: ArrivalAlertInput): EffectAlert | null {
  const name = racerName(input.racer.racerId);

  if (input.eliminated && !input.previouslyEliminated) {
    const effect = findEffect(
      input.effectLog,
      "RACER_ELIMINATED",
      input.racer.instanceId
    );
    const source = String(effect?.data.sourceAbilityId ?? "");
    return {
      tone: "eliminated",
      title: source ? abilityName(source) : "Eliminated",
      detail: source
        ? `${name} is eliminated by ${abilityName(source)}.`
        : `${name} is eliminated on space ${input.position}.`,
      racerInstanceId: input.racer.instanceId
    };
  }

  if (input.tripped && !input.previouslyTripped) {
    const effect = findEffect(
      input.effectLog,
      "RACER_TRIPPED",
      input.racer.instanceId
    );
    const source = String(effect?.data.sourceAbilityId ?? "");
    if (source) {
      const sourceInstanceId = String(effect?.data.sourceRacerId ?? "");
      const sourceName = sourceInstanceId
        ? input.racerNameForInstance?.(sourceInstanceId)
        : undefined;
      return {
        tone: "ability",
        title: abilityName(source),
        detail: sourceName
          ? `${sourceName}'s ${abilityName(source)} trips ${name}.`
          : `${name} is tripped by ${abilityName(source)}.`,
        racerInstanceId: input.racer.instanceId
      };
    }
    if (input.space?.type === "ROCK") {
      return {
        tone: "rock",
        title: "Rock",
        detail: `${name} stops on the rock at space ${input.position} and is tripped.`,
        racerInstanceId: input.racer.instanceId
      };
    }
    const activated = findLatestAbilityForRacer(
      input.effectLog,
      input.racer.instanceId
    );
    if (activated) {
      return {
        tone: "ability",
        title: abilityName(activated),
        detail: `${name} is tripped by ${abilityName(activated)}.`,
        racerInstanceId: input.racer.instanceId
      };
    }
    return {
      tone: "trip",
      title: "Tripped",
      detail: `${name} is tripped on space ${input.position}.`,
      racerInstanceId: input.racer.instanceId
    };
  }

  if (input.space?.type === "STAR" && input.gainedChip) {
    return {
      tone: "star",
      title: "Star",
      detail: `${input.ownerName} collects a bronze chip at space ${input.position}.`,
      racerInstanceId: input.racer.instanceId
    };
  }

  if (input.finished && !input.previouslyFinished) {
    return {
      tone: "finish",
      title: "Finish",
      detail: `${name} reaches the finish!`,
      racerInstanceId: input.racer.instanceId
    };
  }

  return null;
}

function findEffect(
  log: EffectLogEntry[],
  type: string,
  racerId: string
): EffectLogEntry | undefined {
  for (let index = log.length - 1; index >= 0; index -= 1) {
    const entry = log[index]!;
    if (entry.type === type && entry.data.racerId === racerId) return entry;
  }
  return undefined;
}

/**
 * Fallback for self-inflicted trips that are applied after the move (for
 * example Kablooey) and therefore have no dedicated trip event.
 */
function findLatestAbilityForRacer(
  log: EffectLogEntry[],
  racerInstanceId: string
): string | undefined {
  for (let index = log.length - 1; index >= 0; index -= 1) {
    const entry = log[index]!;
    if (
      entry.type === "ABILITY_ACTIVATED" &&
      entry.data.ownerRacerId === racerInstanceId
    ) {
      const abilityId = entry.data.abilityId;
      return typeof abilityId === "string" ? abilityId : undefined;
    }
  }
  return undefined;
}