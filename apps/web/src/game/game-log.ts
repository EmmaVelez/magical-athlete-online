import type {
  EffectLogEntry,
  GameView,
  MovementEvent,
  RaceState
} from "@magical-athlete/shared";
import { TWIST_CARDS } from "@magical-athlete/game-data";
import { abilityName, racerName, titleCase } from "./display";

export type GameLogTone =
  | "move"
  | "ability"
  | "trip"
  | "finish"
  | "warp"
  | "eliminated";

export interface GameLogEntry {
  id: string;
  tone: GameLogTone;
  text: string;
}

/** Keep the rendered feed short; the engine already caps the effect log. */
const MAX_LOG_ENTRIES = 200;

type NameFor = (instanceId: unknown) => string;

/**
 * Builds the visible race feed from the two chronological records the engine
 * keeps: movement history (every space stepped) and the effect log (ability
 * activations, trips, eliminations, finishes).
 */
export function gameLogEntries(
  view: Pick<GameView, "currentRace">
): GameLogEntry[] {
  const race = view.currentRace;
  if (!race) return [];

  const nameFor = createNameFor(race);
  const movements = race.movementHistory.map((movement, index) => ({
    order: movementSequence(movement, index),
    sub: 0,
    index,
    entry: movementEntry(movement, nameFor)
  }));
  const effects = (race.effectLog ?? []).map((effect, index) => ({
    order: effect.sequence,
    sub: 1,
    index,
    entry: effectEntry(effect, nameFor)
  }));

  return [...movements, ...effects]
    .filter(
      (item): item is typeof item & { entry: GameLogEntry } =>
        item.entry !== null
    )
    .sort(
      (a, b) =>
        a.order - b.order || a.sub - b.sub || a.index - b.index
    )
    .slice(-MAX_LOG_ENTRIES)
    .map((item) => item.entry);
}

function createNameFor(race: RaceState): NameFor {
  return (instanceId) => {
    const id = typeof instanceId === "string" ? instanceId : "";
    const racer = race.racers.find(
      (candidate) => candidate.instanceId === id
    );
    if (racer) return racerName(racer.racerId);
    return id ? titleCase(id) : "Someone";
  };
}

/**
 * Movement ids embed the event sequence they were created at
 * (`<game>:movement:<sequence>:<index>`). Falling back to the array index keeps
 * the feed ordered even for hand-built or legacy events.
 */
function movementSequence(movement: MovementEvent, fallback: number): number {
  const match = /:movement:(\d+):\d+$/.exec(movement.id);
  return match ? Number(match[1]) : fallback;
}

function movementEntry(
  movement: MovementEvent,
  nameFor: NameFor
): GameLogEntry | null {
  const name = nameFor(movement.racerInstanceId);
  const { fromPosition: from, toPosition: to } = movement;
  const source = movement.sourceAbilityId
    ? ` with ${abilityName(movement.sourceAbilityId)}`
    : "";

  switch (movement.movementType) {
    case "TRACK_MOVE":
      return {
        id: movement.id,
        tone: "warp",
        text: `${name} followed an arrow from ${from} to ${to}.`
      };
    case "WARP":
      return {
        id: movement.id,
        tone: "warp",
        text: `${name} warped from ${from} to ${to}${source}.`
      };
    case "SWAP":
      return {
        id: movement.id,
        tone: "warp",
        text: `${name} swapped places from ${from} to ${to}${source}.`
      };
    case "PULL":
    case "PUSH":
      return {
        id: movement.id,
        tone: "move",
        text: `${name} was ${movement.movementType.toLowerCase()}ed from ${from} to ${to}${source}.`
      };
    case "POWER_MOVE":
      return {
        id: movement.id,
        tone: "ability",
        text: `${name} moved from ${from} to ${to}${source}.`
      };
    case "MAIN_MOVE":
    default:
      return {
        id: movement.id,
        tone: "move",
        text: `${name} moved ${spaces(Math.abs(to - from))} (${from} → ${to})${source}.`
      };
  }
}

function effectEntry(
  effect: EffectLogEntry,
  nameFor: NameFor
): GameLogEntry | null {
  const id = `effect:${effect.sequence}`;
  switch (effect.type) {
    case "TWIST_DRAWN":
      return {
        id,
        tone: "ability",
        text: "The twist is drawn!"
      };
    case "TWIST_CARD_APPLIED": {
      const name = asString(effect.data.name) ?? titleCase(asString(effect.data.card) ?? "Twist");
      const text = asString(effect.data.text);
      return {
        id,
        tone: "ability",
        text: text ? `Twist: ${name} — ${text}` : `Twist: ${name}`
      };
    }
    case "ABILITY_ACTIVATED":
      return {
        id,
        tone: "ability",
        text: `${nameFor(
          effect.data.ownerRacerId ?? effect.actorRacerId
        )} used ${abilityName(asString(effect.data.abilityId))}.`
      };
    case "RACER_TRIPPED":
      return {
        id,
        tone: "trip",
        text: `${nameFor(effect.data.racerId)} was tripped${sourceSuffix(
          effect.data.sourceAbilityId
        )}.`
      };
    case "RACER_ELIMINATED": {
      const twistCard = asString(effect.data.twistCard);
      const twistName = twistCard
        ? TWIST_CARDS[twistCard as keyof typeof TWIST_CARDS]?.name
        : undefined;
      return {
        id,
        tone: "eliminated",
        text: `${nameFor(effect.data.racerId)} was eliminated${
          twistName
            ? ` by ${twistName}`
            : sourceSuffix(effect.data.sourceAbilityId)
        }.`
      };
    }
    case "RACER_FINISHED":
      return {
        id,
        tone: "finish",
        text: `${nameFor(effect.data.racerId)} reached the finish!`
      };
    // Moves are already described from movement history, so their mirror
    // events would duplicate every line. Stops and passes are incidental.
    case "RACER_MOVED":
    case "RACER_WARPED":
    case "RACER_STOPPED":
    case "RACER_PASSED":
    case "RACERS_SHARE_SPACE":
      return null;
    default:
      return null;
  }
}

function sourceSuffix(sourceAbilityId: unknown): string {
  const source = asString(sourceAbilityId);
  return source ? ` by ${abilityName(source)}` : "";
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function spaces(count: number): string {
  return `${count} space${count === 1 ? "" : "s"}`;
}