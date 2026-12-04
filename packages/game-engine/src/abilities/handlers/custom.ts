import { ABILITY_DEFINITIONS } from "@magical-athlete/game-data";
import type { RaceState } from "@magical-athlete/shared";
import type { AbilityEffect, AbilityHandler } from "../types";

/**
 * Handlers for the fan-made racer set.
 *
 * Several cards use concepts the base game does not model directly. The
 * interpretations used here are documented on each handler and in
 * `docs/custom-racers.md`; they are deliberately conservative so a custom
 * racer never blocks the turn flow.
 */

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];
}

function move(
  racerInstanceId: string,
  amount: number,
  sourceAbilityId: string,
  movementType: "POWER_MOVE" | "PULL" | "PUSH" = "POWER_MOVE"
): AbilityEffect {
  return {
    type: "MOVE_RACER",
    racerInstanceId,
    amount,
    movementType,
    sourceAbilityId,
    countsAsMove: true,
    countsForPassing: amount > 0,
    triggersOnStop: true
  };
}

function warp(
  racerInstanceId: string,
  toPosition: number,
  sourceAbilityId: string
): AbilityEffect {
  return {
    type: "WARP_RACER",
    racerInstanceId,
    toPosition,
    sourceAbilityId,
    triggersOnStop: true
  };
}

function eliminate(
  racerInstanceId: string,
  sourceAbilityId: string
): AbilityEffect {
  return {
    type: "ELIMINATE_RACER",
    racerInstanceId,
    sourceAbilityId
  };
}

function advanceInstead(
  ownerRacerId: string,
  amount: number,
  sourceAbilityId: string
): AbilityEffect[] {
  return [
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: ownerRacerId,
      amount,
      sourceAbilityId
    },
    {
      type: "SKIP_ROLL",
      racerInstanceId: ownerRacerId,
      sourceAbilityId
    }
  ];
}

function activeRacers(state: { currentRace?: RaceState | null }) {
  return (
    state.currentRace?.racers.filter(
      (racer) => !racer.eliminated && !racer.finished
    ) ?? []
  );
}

function counterList(state: { currentRace?: RaceState | null }) {
  return state.currentRace?.boardCounters ?? [];
}

function sameSpaceRacers(
  state: { currentRace?: RaceState | null },
  racerInstanceId: string,
  position: number
) {
  return (
    state.currentRace?.racers.filter(
      (racer) =>
        racer.instanceId !== racerInstanceId &&
        !racer.eliminated &&
        !racer.finished &&
        racer.position === position
    ) ?? []
  );
}

/** Bride needs to know whether a racer is male. Cards are not data-tagged, so
 * known female racers are listed and every other racer defaults to male. */
const NON_MALE_RACER_IDS = new Set([
  "baba_yaga",
  "cheerleader",
  "bride",
  "amazon",
  "angel",
  "banshee",
  "butterfly",
  "canary",
  "cecaelia",
  "centipede",
  "chameleon",
  "chihuahua",
  "chupacabra",
  "cleric",
  "clone",
  "cocoon",
  "cowgirl",
  "dalmatian",
  "dame",
  "dark_elf",
  "death_worm"
]);

function isMale(racerId: string): boolean {
  return !NON_MALE_RACER_IDS.has(racerId);
}

function rollingRacerId(event: { data: Record<string, unknown> }): string | undefined {
  return (
    asString(event.data.rollerRacerId) ?? asString(event.data.racerId)
  );
}

function sharers(
  state: { currentRace?: RaceState | null },
  ownerRacerId: string,
  event: { data: Record<string, unknown> }
) {
  const racerIds = asStringArray(event.data.racerIds);
  return activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== ownerRacerId && racerIds.includes(racer.instanceId)
  );
}

function playerCounter(
  state: { players: Array<{ id: string; counters?: Record<string, number> }> },
  playerId: string,
  key: string
): number {
  return (
    state.players.find((player) => player.id === playerId)?.counters?.[key] ?? 0
  );
}

/** The next space with a printed mark (a multiple of five). */
function nextMarkedSpace(position: number, finishPosition: number): number {
  return Math.min(Math.ceil((position + 1) / 5) * 5, finishPosition);
}

export const achillesMarked: AbilityHandler = ({ owner, trigger }) => [
  move(owner.instanceId, -6, trigger.abilityId)
];

export const flatRollBonusTwo: AbilityHandler = ({ owner, trigger, event }) => {
  const target = asString(event.data.targetRacerId);
  if (target !== owner.instanceId) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: owner.instanceId,
      amount: 2,
      sourceAbilityId: trigger.abilityId,
      duration: "TURN"
    }
  ];
};

export const flatRollBonusSix: AbilityHandler = ({ owner, trigger, event }) => {
  const target = asString(event.data.targetRacerId);
  if (target !== owner.instanceId) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: owner.instanceId,
      amount: 6,
      sourceAbilityId: trigger.abilityId,
      duration: "TURN"
    }
  ];
};

export const acrobatMoveToClosest: AbilityHandler = ({
  owner,
  trigger,
  state,
  track
}) => {
  const racerPositions = activeRacers(state)
    .filter(
      (racer) =>
        racer.instanceId !== owner.instanceId && racer.position > owner.position
    )
    .map((racer) => racer.position);
  const counterPositions = counterList(state)
    .filter((counter) => counter.position > owner.position)
    .map((counter) => counter.position);
  const pointPositions = track.spaces
    .filter(
      (space) => space.index > owner.position && space.type === "STAR"
    )
    .map((space) => space.index);
  const candidates = [...racerPositions, ...counterPositions, ...pointPositions];
  if (candidates.length === 0) return [];
  return [warp(owner.instanceId, Math.min(...candidates), trigger.abilityId)];
};

export const adventurerRollD12: AbilityHandler = ({
  owner,
  trigger,
  track,
  random
}) => {
  const roll = random.rollDie(12);
  const amount =
    roll === 1 ? Math.max(0, track.finishPosition - owner.position) : 1;
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};

export const ahoolSwap: AbilityHandler = ({ owner, trigger, event, state }) => {
  const actorId = asString(event.data.racerId);
  if (!actorId) return [];

  if (actorId !== owner.instanceId) {
    return [
      {
        type: "SWAP_RACERS",
        firstRacerInstanceId: owner.instanceId,
        secondRacerInstanceId: actorId,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }

  const requested = asString(trigger.parameters.targetRacerId);
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.instanceId);
  if (options.length === 0) return [];

  if (requested && options.includes(requested)) {
    return [
      {
        type: "SWAP_RACERS",
        firstRacerInstanceId: owner.instanceId,
        secondRacerInstanceId: requested,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }

  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose a racer to swap spaces with.",
      options,
      sourceAbilityId: trigger.abilityId,
      parameterName: "targetRacerId",
      valueType: "string"
    }
  ];
};

export const airElementalPlace: AbilityHandler = ({
  owner,
  trigger,
  track
}) => {
  const positions = [6, 22].filter(
    (position) => position < track.finishPosition
  );
  return positions.map((position, index) => ({
    type: "PLACE_COUNTER" as const,
    kind: "air_elemental",
    position,
    sourceAbilityId: trigger.abilityId,
    ownerId: owner.ownerId,
    ownerRacerId: owner.instanceId,
    data: { order: index + 1 }
  }));
};

export const airElementalTrap: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  const racerId = asString(event.data.racerId);
  if (!racerId || racerId === owner.instanceId) return [];
  const position = asNumber(event.data.position);
  if (position === undefined) return [];
  const counter = counterList(state).find(
    (candidate) =>
      candidate.kind === "air_elemental" && candidate.position === position
  );
  if (!counter) return [];
  const order = asNumber(counter.data?.order) ?? 1;
  return [warp(racerId, order === 1 ? 0 : 15, trigger.abilityId)];
};

export const alienGather: AbilityHandler = ({ owner, trigger, state, track }) => {
  const destination = Math.min(owner.position + 1, track.finishPosition);
  return activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => warp(racer.instanceId, destination, trigger.abilityId));
};

export const alligatorChomp: AbilityHandler = ({
  owner,
  trigger,
  event,
  random
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const otherId = racerIds.find((racerId) => racerId !== owner.instanceId);
  if (!otherId) return [];
  return [
    eliminate(otherId, trigger.abilityId),
    move(owner.instanceId, random.rollDie(4), trigger.abilityId)
  ];
};

export const allosaurusFollowFour: AbilityHandler = ({ owner, trigger, event }) => {
  const racerId = asString(event.data.racerId);
  const from = asNumber(event.data.fromPosition);
  const to = asNumber(event.data.toPosition);
  if (!racerId || racerId === owner.instanceId) return [];
  if (from === undefined || to === undefined) return [];
  const delta = to - from;
  if (delta !== 4 && delta !== -4) return [];
  return [move(owner.instanceId, delta, trigger.abilityId)];
};

export const advanceFiveInstead: AbilityHandler = ({ owner, trigger }) =>
  advanceInstead(owner.instanceId, 5, trigger.abilityId);

export const advanceThreeInstead: AbilityHandler = ({ owner, trigger }) =>
  advanceInstead(owner.instanceId, 3, trigger.abilityId);

export const amphisbaenaDestroyAdjacent: AbilityHandler = ({
  owner,
  trigger,
  state
}) => {
  const requested = asString(trigger.parameters.targetRacerId);
  const candidates = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      Math.abs(racer.position - owner.position) === 1
  );
  if (candidates.length === 0) return [];
  if (requested && candidates.some((racer) => racer.instanceId === requested)) {
    return [eliminate(requested, trigger.abilityId)];
  }
  if (candidates.length === 1) {
    return [eliminate(candidates[0]!.instanceId, trigger.abilityId)];
  }
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose a racer directly in front of or behind Amphisbaena.",
      options: candidates.map((racer) => racer.instanceId),
      sourceAbilityId: trigger.abilityId,
      parameterName: "targetRacerId",
      valueType: "string"
    }
  ];
};

export const androidCountUp: AbilityHandler = ({ owner, trigger }) => {
  const turn = (asNumber(owner.temporaryData.androidTurn) ?? 0) + 1;
  return [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "androidTurn",
      value: turn,
      sourceAbilityId: trigger.abilityId
    },
    ...advanceInstead(
      owner.instanceId,
      Math.min(turn, 5),
      trigger.abilityId
    )
  ];
};

export const angelPlaceAuras: AbilityHandler = ({ owner, trigger, state, track }) => {
  const occupied = new Set(counterList(state).map((counter) => counter.position));
  const positions: number[] = [];
  for (
    let position = 3;
    position < track.finishPosition && positions.length < 5;
    position += 1
  ) {
    if (occupied.has(position)) continue;
    if (positions.some((chosen) => Math.abs(chosen - position) < 3)) continue;
    positions.push(position);
  }
  return positions.map((position, index) => ({
    type: "PLACE_COUNTER" as const,
    kind: "angel_aura",
    position,
    sourceAbilityId: trigger.abilityId,
    ownerId: owner.ownerId,
    ownerRacerId: owner.instanceId,
    data: { order: index + 1 }
  }));
};

export const angelAuraTrigger: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || position === undefined) return [];
  const counter = counterList(state).find(
    (candidate) =>
      candidate.kind === "angel_aura" && candidate.position === position
  );
  if (!counter) return [];
  return [
    {
      type: "REMOVE_COUNTER",
      counterId: counter.id,
      sourceAbilityId: trigger.abilityId
    },
    move(
      racerId,
      racerId === owner.instanceId ? 2 : 1,
      trigger.abilityId
    )
  ];
};

export const antRollD4PlusOne: AbilityHandler = ({ owner, trigger, random }) => {
  const amount = random.rollDie(4) + 1;
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};

export const apparitionAdvancePerRacer: AbilityHandler = ({
  owner,
  trigger,
  state
}) => {
  const racersAhead = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId && racer.position > owner.position
  ).length;
  if (racersAhead === 0) return [];
  return [move(owner.instanceId, racersAhead, trigger.abilityId)];
};

export const archerDestroyThreeAhead: AbilityHandler = ({
  owner,
  trigger,
  state
}) => {
  const requested = asString(trigger.parameters.targetRacerId);
  const candidates = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      racer.position === owner.position + 3
  );
  if (candidates.length === 0) return [];
  const targetId =
    (requested && candidates.some((racer) => racer.instanceId === requested)
      ? requested
      : candidates.length === 1
        ? candidates[0]!.instanceId
        : undefined);
  if (!targetId) {
    return [
      {
        type: "REQUEST_DECISION",
        playerId: owner.ownerId,
        prompt: "Choose a racer exactly three spaces ahead.",
        options: candidates.map((racer) => racer.instanceId),
        sourceAbilityId: trigger.abilityId,
        parameterName: "targetRacerId",
        valueType: "string"
      }
    ];
  }
  return [
    eliminate(targetId, trigger.abilityId),
    move(owner.instanceId, 1, trigger.abilityId)
  ];
};

export const archivistRollD10: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(10);
  return advanceInstead(
    owner.instanceId,
    roll >= 9 ? 0 : roll,
    trigger.abilityId
  );
};

export const argusLoseCrowdedTurn: AbilityHandler = ({
  owner,
  trigger,
  state
}) => {
  const sharing = sameSpaceRacers(state, owner.instanceId, owner.position).length;
  if (sharing < 2) return [];
  return [
    {
      type: "SKIP_MAIN_MOVE",
      racerInstanceId: owner.instanceId,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const argusBlockPassing: AbilityHandler = () => [];

export const aristocratStartPoints: AbilityHandler = ({ owner, trigger }) => [
  {
    type: "AWARD_POINTS",
    playerId: owner.ownerId,
    points: 5,
    sourceAbilityId: trigger.abilityId
  }
];

export const aristocratSharePenalty: AbilityHandler = ({
  owner,
  trigger,
  event
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  return [
    {
      type: "REMOVE_POINTS",
      playerId: owner.ownerId,
      points: 1,
      sourceAbilityId: trigger.abilityId
    },
    move(owner.instanceId, -1, trigger.abilityId)
  ];
};

export const armadilloImmune: AbilityHandler = () => [];

export const armadilloShareAdvance: AbilityHandler = ({
  owner,
  trigger,
  event
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  return [move(owner.instanceId, 2, trigger.abilityId)];
};

export const assassinMark: AbilityHandler = ({ owner, trigger, state }) => {
  if (state.currentRace?.raceNumber !== 1) return [];
  const requested = asString(trigger.parameters.targetRacerId);
  const options = activeRacers(state)
    .filter((racer) => racer.ownerId !== owner.ownerId)
    .map((racer) => racer.instanceId);
  if (options.length === 0) return [];
  if (requested && options.includes(requested)) {
    return [eliminate(requested, trigger.abilityId)];
  }
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose a racer for the Assassin to destroy.",
      options,
      sourceAbilityId: trigger.abilityId,
      parameterName: "targetRacerId",
      valueType: "string"
    }
  ];
};

export const astronautRoll3D20: AbilityHandler = ({ owner, trigger, random }) => {
  const turn = (asNumber(owner.temporaryData.astronautTurn) ?? 0) + 1;
  const amount =
    random.rollDie(20) + random.rollDie(20) + random.rollDie(20);
  return [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "astronautTurn",
      value: turn,
      sourceAbilityId: trigger.abilityId
    },
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "astronautNoPlace",
      value: turn <= 2,
      sourceAbilityId: trigger.abilityId
    },
    ...advanceInstead(owner.instanceId, amount, trigger.abilityId)
  ];
};

export const atlasStartAt22: AbilityHandler = ({ owner, trigger, track }) => [
  warp(
    owner.instanceId,
    Math.min(22, Math.max(0, track.finishPosition - 1)),
    trigger.abilityId
  )
];

export const atlasAdvanceOne: AbilityHandler = ({ owner, trigger }) =>
  advanceInstead(owner.instanceId, 1, trigger.abilityId);

export const atlasFloor: AbilityHandler = () => [];

export const bakerPlaceFood: AbilityHandler = ({ owner, trigger }) => [
  {
    type: "ADJUST_PLAYER_COUNTER",
    playerId: owner.ownerId,
    key: "food",
    amount: 10,
    sourceAbilityId: trigger.abilityId
  }
];

export const bakerShareFood: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const player = state.players.find((candidate) => candidate.id === owner.ownerId);
  if ((player?.counters?.food ?? 0) <= 0) return [];
  return [
    {
      type: "ADJUST_PLAYER_COUNTER",
      playerId: owner.ownerId,
      key: "food",
      amount: -1,
      sourceAbilityId: trigger.abilityId
    },
    move(owner.instanceId, 1, trigger.abilityId)
  ];
};

export const bakerMarkedGiveFood: AbilityHandler = ({
  owner,
  trigger,
  state
}) => {
  const player = state.players.find((candidate) => candidate.id === owner.ownerId);
  if ((player?.counters?.food ?? 0) <= 0) return [];
  const options = state.players
    .filter((candidate) => candidate.id !== owner.ownerId)
    .map((candidate) => candidate.id);
  if (options.length === 0) return [];
  const requested = asString(trigger.parameters.targetPlayerId);
  if (requested && options.includes(requested)) {
    return [
      {
        type: "ADJUST_PLAYER_COUNTER",
        playerId: owner.ownerId,
        key: "food",
        amount: -1,
        sourceAbilityId: trigger.abilityId
      },
      {
        type: "ADJUST_PLAYER_COUNTER",
        playerId: requested,
        key: "food",
        amount: 1,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose a player to receive one food counter.",
      options,
      sourceAbilityId: trigger.abilityId,
      parameterName: "targetPlayerId",
      valueType: "string"
    }
  ];
};

export const bansheeMoveBehind: AbilityHandler = ({
  owner,
  trigger,
  state
}) => {
  const requested = asString(trigger.parameters.targetRacerId);
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.instanceId);
  if (options.length === 0) return [];
  if (requested && options.includes(requested)) {
    return [
      warp(
        requested,
        Math.max(0, owner.position - 1),
        trigger.abilityId
      )
    ];
  }
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose a racer to move directly behind Banshee.",
      options,
      sourceAbilityId: trigger.abilityId,
      parameterName: "targetRacerId",
      valueType: "string"
    }
  ];
};

export const bardMoveOnSix: AbilityHandler = ({ owner, trigger, event }) => {
  const roll = asNumber(event.data.roll);
  if (roll !== 6) return [];
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const baronMarkedGain: AbilityHandler = ({ owner, trigger }) => [
  {
    type: "AWARD_POINTS",
    playerId: owner.ownerId,
    points: 1,
    sourceAbilityId: trigger.abilityId
  },
  move(owner.instanceId, 1, trigger.abilityId)
];

export const baronSharePenalty: AbilityHandler = ({
  owner,
  trigger,
  event
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  return [
    {
      type: "REMOVE_POINTS",
      playerId: owner.ownerId,
      points: 1,
      sourceAbilityId: trigger.abilityId
    },
    move(owner.instanceId, -1, trigger.abilityId)
  ];
};

export const baronetMarkedPenalty: AbilityHandler = ({ owner, trigger }) => [
  {
    type: "REMOVE_POINTS",
    playerId: owner.ownerId,
    points: 1,
    sourceAbilityId: trigger.abilityId
  },
  move(owner.instanceId, -1, trigger.abilityId)
];

export const baronetShareGain: AbilityHandler = ({
  owner,
  trigger,
  event
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  return [
    {
      type: "AWARD_POINTS",
      playerId: owner.ownerId,
      points: 1,
      sourceAbilityId: trigger.abilityId
    },
    move(owner.instanceId, 1, trigger.abilityId)
  ];
};

export const basiliskDestroySharers: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const destroyable = activeRacers(state).filter(
    (racer) =>
      racerIds.includes(racer.instanceId) &&
      racer.instanceId !== owner.instanceId &&
      racer.racerId !== "armadillo"
  );
  if (destroyable.length === 0) return [];
  return [
    ...destroyable.map((racer) => eliminate(racer.instanceId, trigger.abilityId)),
    move(owner.instanceId, destroyable.length * 5, trigger.abilityId)
  ];
};

export const bearPlaceFood: AbilityHandler = ({ owner, trigger, state, track }) => {
  const available: number[] = [];
  const occupied = new Set(counterList(state).map((counter) => counter.position));
  for (let position = 1; position < track.finishPosition; position += 1) {
    if (!occupied.has(position)) available.push(position);
  }
  const count = Math.min(12, available.length);
  const positions: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const position = available[
      Math.min(
        available.length - 1,
        Math.floor((index * available.length) / count)
      )
    ]!;
    if (!positions.includes(position)) positions.push(position);
  }
  return positions.map((position) => ({
    type: "PLACE_COUNTER" as const,
    kind: "bear_food",
    position,
    sourceAbilityId: trigger.abilityId,
    ownerId: owner.ownerId,
    ownerRacerId: owner.instanceId
  }));
};

export const bearFoodPickup: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || position === undefined) return [];
  const stopped = state.currentRace?.racers.find(
    (candidate) => candidate.instanceId === racerId
  );
  if (!stopped) return [];
  const counter = counterList(state).find(
    (candidate) =>
      candidate.kind === "bear_food" && candidate.position === position
  );
  if (!counter) return [];
  const effects: AbilityEffect[] = [
    {
      type: "REMOVE_COUNTER",
      counterId: counter.id,
      sourceAbilityId: trigger.abilityId
    }
  ];
  if (stopped.ownerId === owner.ownerId) {
    effects.push({
      type: "ADJUST_PLAYER_COUNTER",
      playerId: owner.ownerId,
      key: "food",
      amount: 1,
      sourceAbilityId: trigger.abilityId
    });
  }
  return effects;
};

export const beetleRollD4: AbilityHandler = ({
  owner,
  trigger,
  event,
  random
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  return [move(owner.instanceId, random.rollDie(4), trigger.abilityId)];
};

export const behemothRollD10MinusOne: AbilityHandler = ({
  owner,
  trigger,
  random
}) => {
  const amount = Math.max(0, random.rollDie(10) - 1);
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};

export const beipiaosaurusFollowTwo: AbilityHandler = ({
  owner,
  trigger,
  event
}) => {
  const racerId = asString(event.data.racerId);
  const from = asNumber(event.data.fromPosition);
  const to = asNumber(event.data.toPosition);
  if (!racerId || racerId === owner.instanceId) return [];
  if (from === undefined || to === undefined) return [];
  const delta = to - from;
  if (delta !== 2 && delta !== -2) return [];
  return [move(owner.instanceId, delta, trigger.abilityId)];
};

export const bigfootDisplaceStart: AbilityHandler = ({
  owner,
  trigger,
  state,
  track
}) => {
  const destination = Math.min(15, Math.max(0, track.finishPosition - 1));
  return activeRacers(state)
    .filter(
      (racer) =>
        racer.instanceId !== owner.instanceId && racer.position === 0
    )
    .map((racer) => warp(racer.instanceId, destination, trigger.abilityId));
};

export const birdsStartOnD12: AbilityHandler = ({
  owner,
  trigger,
  track,
  random
}) => {
  const roll = random.rollDie(12);
  return [
    warp(
      owner.instanceId,
      Math.min(roll, Math.max(0, track.finishPosition - 1)),
      trigger.abilityId
    )
  ];
};

export const blobPlaceCounter: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const others = activeRacers(state).filter(
    (racer) =>
      racerIds.includes(racer.instanceId) &&
      racer.instanceId !== owner.instanceId
  );
  if (others.length === 0) return [];

  const existing = counterList(state).filter(
    (counter) =>
      counter.kind === "blob" && counter.ownerRacerId === owner.instanceId
  );
  const occupied = new Set(existing.map((counter) => counter.position));
  let count = existing.length;
  const effects: AbilityEffect[] = [];

  for (const other of others) {
    if (count >= 5) break;
    let position = other.position + 2;
    while (position < track.finishPosition && occupied.has(position)) {
      position += 2;
    }
    position = Math.min(position, Math.max(0, track.finishPosition - 1));
    effects.push({
      type: "PLACE_COUNTER",
      kind: "blob",
      position,
      sourceAbilityId: trigger.abilityId,
      ownerId: owner.ownerId,
      ownerRacerId: owner.instanceId
    });
    occupied.add(position);
    count += 1;
  }

  if (count >= 5) {
    effects.push(warp(owner.instanceId, track.finishPosition, trigger.abilityId));
  }
  return effects;
};

export const bouncerPushOrRoll: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const other = activeRacers(state).find(
    (racer) =>
      racerIds.includes(racer.instanceId) &&
      racer.instanceId !== owner.instanceId
  );
  if (!other) return [];
  const mode = asString(trigger.parameters.mode);
  if (!mode) {
    return [
      {
        type: "REQUEST_DECISION",
        playerId: other.ownerId,
        prompt: `${other.racerId} must move back 3 spaces or roll 1d6.`,
        options: ["MOVE_BACK_3", "ROLL_D6"],
        sourceAbilityId: trigger.abilityId,
        parameterName: "mode",
        valueType: "string"
      }
    ];
  }
  const amount = mode === "ROLL_D6" ? random.rollDie(6) : 3;
  return [move(other.instanceId, -amount, trigger.abilityId)];
};

export const bountyHunterChoose: AbilityHandler = ({ owner, trigger, state }) => {
  const requested = asString(trigger.parameters.targetPlayerId);
  const options = state.players
    .filter((player) => player.id !== owner.ownerId)
    .map((player) => player.id);
  if (options.length === 0) return [];
  if (requested && options.includes(requested)) {
    return [
      {
        type: "SET_TEMPORARY_DATA",
        racerInstanceId: owner.instanceId,
        key: "bountyTargetPlayerId",
        value: requested,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose the player whose racer is your bounty.",
      options,
      sourceAbilityId: trigger.abilityId,
      parameterName: "targetPlayerId",
      valueType: "string"
    }
  ];
};

export const bountyHunterClaim: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const targetPlayerId = asString(owner.temporaryData.bountyTargetPlayerId);
  if (!targetPlayerId) return [];
  const target = activeRacers(state).find(
    (racer) =>
      racerIds.includes(racer.instanceId) &&
      racer.instanceId !== owner.instanceId &&
      racer.ownerId === targetPlayerId
  );
  if (!target) return [];
  return [
    warp(owner.instanceId, track.finishPosition, trigger.abilityId),
    warp(target.instanceId, 0, trigger.abilityId)
  ];
};

export const brideShareSpace: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const others = activeRacers(state).filter(
    (racer) =>
      racerIds.includes(racer.instanceId) &&
      racer.instanceId !== owner.instanceId
  );
  if (others.some((racer) => isMale(racer.racerId))) {
    return [
      warp(
        owner.instanceId,
        Math.min(15, Math.max(0, track.finishPosition - 1)),
        trigger.abilityId
      )
    ];
  }
  return [move(owner.instanceId, 2, trigger.abilityId)];
};

export const brownieStepToEight: AbilityHandler = ({ owner, trigger, track }) => {
  const amount =
    owner.position >= 7
      ? Math.max(0, track.finishPosition - owner.position)
      : 1;
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};

export const bunyipPushBackThree: AbilityHandler = ({ owner, trigger, state }) =>
  activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => move(racer.instanceId, -3, trigger.abilityId, "PUSH"));

export const burningManStartAtEight: AbilityHandler = ({ owner, trigger, track }) => [
  warp(
    owner.instanceId,
    Math.min(8, Math.max(0, track.finishPosition - 1)),
    trigger.abilityId
  )
];

export const burningManLoseRace: AbilityHandler = ({ owner, trigger, event }) => {
  const passerId = asString(event.data.racerId);
  const passedId = asString(event.data.passedRacerId);
  if (passedId !== owner.instanceId || !passerId || passerId === owner.instanceId) {
    return [];
  }
  return [eliminate(owner.instanceId, trigger.abilityId)];
};

export const butcherShareSpace: AbilityHandler = ({
  owner,
  trigger,
  event
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const otherId = racerIds.find((racerId) => racerId !== owner.instanceId);
  if (!otherId) return [];
  return [
    eliminate(otherId, trigger.abilityId),
    move(owner.instanceId, 1, trigger.abilityId),
    {
      type: "ADJUST_PLAYER_COUNTER",
      playerId: owner.ownerId,
      key: "food",
      amount: 1,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const butterflyRollD4PlusThree: AbilityHandler = ({
  owner,
  trigger,
  random
}) => {
  const amount = random.rollDie(4) + 3;
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};
export const caterpillarConditional: AbilityHandler = ({
  owner,
  trigger,
  random
}) => {
  if (owner.position < 15) return [];
  return advanceInstead(owner.instanceId, random.rollDie(4) + 3, trigger.abilityId);
};

export const cecaeliaShift: AbilityHandler = ({ owner, trigger, event }) => {
  const roll = asNumber(event.data.roll);
  if (roll === 3) return [move(owner.instanceId, 4, trigger.abilityId)];
  if (roll === 5) return [move(owner.instanceId, -4, trigger.abilityId)];
  return [];
};

export const centipedeD20: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(20);
  if (roll === 1) return [eliminate(owner.instanceId, trigger.abilityId)];
  return advanceInstead(owner.instanceId, Math.floor(roll / 2), trigger.abilityId);
};

export const chameleonCopy: AbilityHandler = ({
  owner,
  trigger,
  state,
  random
}) => {
  const candidates = activeRacers(state).filter(
    (racer) => racer.instanceId !== owner.instanceId
  );
  if (candidates.length === 0) return [];

  const storedPicks = asStringArray(owner.temporaryData.chameleonPicks);
  const stored = candidates.filter((racer) =>
    storedPicks.includes(racer.instanceId)
  );
  let picks = stored;
  if (picks.length === 0) {
    const pool = [...candidates];
    picks = [];
    while (picks.length < 2 && pool.length > 0) {
      const index = pool.length === 1 ? 0 : random.rollDie(pool.length) - 1;
      picks.push(pool.splice(index, 1)[0]!);
    }
  }

  const requested = asString(trigger.parameters.targetRacerId);
  const chosen =
    picks.find((racer) => racer.instanceId === requested) ??
    (picks.length === 1 ? picks[0] : undefined);
  if (!chosen) {
    return [
      ...(stored.length > 0
        ? []
        : [
            {
              type: "SET_TEMPORARY_DATA" as const,
              racerInstanceId: owner.instanceId,
              key: "chameleonPicks",
              value: picks.map((racer) => racer.instanceId),
              sourceAbilityId: trigger.abilityId
            }
          ]),
      {
        type: "REQUEST_DECISION",
        playerId: owner.ownerId,
        prompt: "Choose which drawn racer ability Chameleon copies.",
        options: picks.map((racer) => racer.instanceId),
        sourceAbilityId: trigger.abilityId,
        parameterName: "targetRacerId",
        valueType: "string"
      }
    ];
  }

  const abilityIds = ABILITY_DEFINITIONS.filter(
    (definition) =>
      definition.racerId === chosen.racerId &&
      definition.timing !== "before_race" &&
      definition.handler !== "copy_lead_ability"
  ).map((definition) => definition.id);
  if (abilityIds.length === 0) return [];
  return [
    {
      type: "SET_ACTIVE_ABILITIES",
      racerInstanceId: owner.instanceId,
      abilityIds,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const chaosRotate: AbilityHandler = ({ trigger }) => [
  { type: "ROTATE_RACER_OWNERS", sourceAbilityId: trigger.abilityId }
];

export const chefPlaceFood: AbilityHandler = ({ owner, trigger }) => [
  {
    type: "ADJUST_PLAYER_COUNTER",
    playerId: owner.ownerId,
    key: "food",
    amount: 10,
    sourceAbilityId: trigger.abilityId
  }
];

export const chefShareFood: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  if (playerCounter(state, owner.ownerId, "food") <= 0) return [];
  return [
    {
      type: "ADJUST_PLAYER_COUNTER",
      playerId: owner.ownerId,
      key: "food",
      amount: -1,
      sourceAbilityId: trigger.abilityId
    },
    {
      type: "ADJUST_PLAYER_COUNTER",
      playerId: other.ownerId,
      key: "food",
      amount: 1,
      sourceAbilityId: trigger.abilityId
    },
    move(owner.instanceId, 1, trigger.abilityId)
  ];
};

export const chefMarkedFood: AbilityHandler = ({ owner, trigger, state }) => {
  if (playerCounter(state, owner.ownerId, "food") <= 0) return [];
  return [
    {
      type: "ADJUST_PLAYER_COUNTER",
      playerId: owner.ownerId,
      key: "food",
      amount: -1,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const chiefRerollTwo: AbilityHandler = ({
  owner,
  trigger,
  event,
  random
}) => {
  if (rollingRacerId(event) !== owner.instanceId) return [];
  if (asNumber(event.data.roll) !== 2) return [];
  return [
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount: random.rollDie(6),
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const chickenRollD8: AbilityHandler = ({ owner, trigger, random }) =>
  advanceInstead(owner.instanceId, random.rollDie(8), trigger.abilityId);

export const chickenShareBack: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  if (sharers(state, owner.instanceId, event).length === 0) return [];
  return [move(owner.instanceId, -1, trigger.abilityId)];
};

export const chihuahuaAnkles: AbilityHandler = ({ trigger, state }) =>
  state.players.map((player) => ({
    type: "ADJUST_PLAYER_COUNTER" as const,
    playerId: player.id,
    key: "ankle",
    amount: 1,
    sourceAbilityId: trigger.abilityId
  }));

export const chihuahuaShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  const other = sharers(state, owner.instanceId, event).find(
    (racer) => playerCounter(state, racer.ownerId, "ankle") > 0
  );
  if (!other) return [];
  return [
    eliminate(other.instanceId, trigger.abilityId),
    {
      type: "ADJUST_PLAYER_COUNTER",
      playerId: other.ownerId,
      key: "ankle",
      amount: -1,
      sourceAbilityId: trigger.abilityId
    },
    move(owner.instanceId, 6, trigger.abilityId)
  ];
};

export const chimeraBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = random.rollDie(10);
  const defender = random.rollDie(6);
  if (attacker > defender) return [move(owner.instanceId, 3, trigger.abilityId)];
  if (attacker < defender) {
    return [
      move(owner.instanceId, -3, trigger.abilityId),
      move(other.instanceId, 3, trigger.abilityId)
    ];
  }
  return [];
};

export const chineseDragonMove: AbilityHandler = ({
  owner,
  trigger,
  state,
  track
}) => {
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.instanceId);
  if (options.length === 0) return [];
  const requested = asString(trigger.parameters.targetRacerId);
  if (requested && options.includes(requested)) {
    return [
      warp(
        requested,
        Math.min(12, Math.max(0, track.finishPosition - 1)),
        trigger.abilityId
      ),
      {
        type: "SKIP_MAIN_MOVE",
        racerInstanceId: owner.instanceId,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose a racer to move to space 12.",
      options,
      sourceAbilityId: trigger.abilityId,
      parameterName: "targetRacerId",
      valueType: "string"
    }
  ];
};

export const chupacabraStart: AbilityHandler = ({ owner, trigger }) => {
  const count = asNumber(owner.temporaryData.captureCounters) ?? 0;
  if (count <= 0) return [];
  return [move(owner.instanceId, count, trigger.abilityId)];
};

export const chupacabraShare: AbilityHandler = ({ owner, trigger }) => [
  {
    type: "SET_TEMPORARY_DATA",
    racerInstanceId: owner.instanceId,
    key: "captureCounters",
    value: (asNumber(owner.temporaryData.captureCounters) ?? 0) + 1,
    sourceAbilityId: trigger.abilityId
  },
  move(owner.instanceId, -1, trigger.abilityId)
];

export const cicadaAdvance: AbilityHandler = ({
  owner,
  trigger,
  track
}) => {
  if (track.finishPosition - owner.position < 16) return [];
  return [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "cicadaSkipTurns",
      value: 4,
      sourceAbilityId: trigger.abilityId
    },
    ...advanceInstead(owner.instanceId, 15, trigger.abilityId)
  ];
};

export const cicadaSkip: AbilityHandler = ({ owner, trigger }) => {
  const turns = asNumber(owner.temporaryData.cicadaSkipTurns) ?? 0;
  if (turns <= 0) return [];
  return [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "cicadaSkipTurns",
      value: turns - 1,
      sourceAbilityId: trigger.abilityId
    },
    {
      type: "SKIP_MAIN_MOVE",
      racerInstanceId: owner.instanceId,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const clericShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  const otherRacers = sharers(state, owner.instanceId, event);
  if (otherRacers.length < 2) return [];

  const effects: AbilityEffect[] = [
    move(owner.instanceId, 10, trigger.abilityId)
  ];
  const requested = asString(trigger.parameters.targetRacerId);
  const chosen = otherRacers.find((racer) => racer.instanceId === requested);
  const target = chosen ?? (otherRacers.length === 1 ? otherRacers[0] : undefined);
  if (target) {
    effects.push(move(target.instanceId, -3, trigger.abilityId));
    return effects;
  }
  effects.push({
    type: "REQUEST_DECISION",
    playerId: owner.ownerId,
    prompt: "Choose one of the sharers to move back 3.",
    options: otherRacers.map((racer) => racer.instanceId),
    sourceAbilityId: trigger.abilityId,
    parameterName: "targetRacerId",
    valueType: "string"
  });
  return effects;
};

export const clonePlace: AbilityHandler = ({ owner, trigger }) =>
  [0, 1].map((index) => ({
    type: "PLACE_COUNTER" as const,
    kind: "clone",
    position: 0,
    sourceAbilityId: trigger.abilityId,
    ownerId: owner.ownerId,
    ownerRacerId: owner.instanceId,
    data: { index }
  }));

export const cloneRoll: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
  random
}) => {
  const clones = counterList(state).filter(
    (counter) =>
      counter.kind === "clone" && counter.ownerRacerId === owner.instanceId
  );
  if (clones.length === 0) return [];

  const effects: AbilityEffect[] = [];
  for (const clone of clones) {
    const roll = random.rollDie(6);
    if (clone.position + roll >= track.finishPosition) {
      effects.push({
        type: "REMOVE_COUNTER",
        counterId: clone.id,
        sourceAbilityId: trigger.abilityId
      });
      effects.push(move(owner.instanceId, 5, trigger.abilityId));
    } else {
      effects.push({
        type: "MOVE_COUNTER",
        counterId: clone.id,
        amount: roll,
        sourceAbilityId: trigger.abilityId
      });
    }
  }
  return effects;
};

export const clownSwitch: AbilityHandler = ({ owner, trigger, state }) => {
  const options = activeRacers(state)
    .filter((racer) => racer.ownerId !== owner.ownerId)
    .map((racer) => racer.instanceId);
  if (options.length === 0) return [];
  const requested = asString(trigger.parameters.targetRacerId);
  if (requested && options.includes(requested)) {
    return [
      {
        type: "SWAP_RACER_OWNERS",
        firstRacerInstanceId: owner.instanceId,
        secondRacerInstanceId: requested,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose an opponent racer card to take with Clown.",
      options,
      sourceAbilityId: trigger.abilityId,
      parameterName: "targetRacerId",
      valueType: "string"
    }
  ];
};

export const clownfishSwitch: AbilityHandler = ({ owner, trigger, state }) => {
  const other = sameSpaceRacers(state, owner.instanceId, owner.position)[0];
  if (!other) return [];
  return [
    {
      type: "SWAP_RACER_OWNERS",
      firstRacerInstanceId: owner.instanceId,
      secondRacerInstanceId: other.instanceId,
      sourceAbilityId: trigger.abilityId
    },
    move(owner.instanceId, 1, trigger.abilityId)
  ];
};

export const cobraDestroyTwoAhead: AbilityHandler = ({
  owner,
  trigger,
  state
}) => {
  const candidates = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      racer.position === owner.position + 2
  );
  if (candidates.length === 0) return [];
  const requested = asString(trigger.parameters.targetRacerId);
  const target =
    candidates.find((racer) => racer.instanceId === requested) ??
    (candidates.length === 1 ? candidates[0] : undefined);
  if (!target) {
    return [
      {
        type: "REQUEST_DECISION",
        playerId: owner.ownerId,
        prompt: "Choose which racer exactly two spaces ahead Cobra destroys.",
        options: candidates.map((racer) => racer.instanceId),
        sourceAbilityId: trigger.abilityId,
        parameterName: "targetRacerId",
        valueType: "string"
      }
    ];
  }
  return [
    eliminate(target.instanceId, trigger.abilityId),
    /* Replacement costs are not modelled; use a representative cost of 3. */
    move(owner.instanceId, 3, trigger.abilityId)
  ];
};

export const cockroachRoll: AbilityHandler = ({
  owner,
  trigger,
  state,
  random
}) => {
  const roll = random.rollDie(10);
  const destination = owner.position + roll;
  const otherPositions = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.position);
  const leading =
    otherPositions.length === 0 || destination > Math.max(...otherPositions);
  return [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "cockroachSkipTurn",
      value: leading,
      sourceAbilityId: trigger.abilityId
    },
    move(owner.instanceId, roll, trigger.abilityId)
  ];
};

export const cockroachSkip: AbilityHandler = ({ owner, trigger }) => {
  if (owner.temporaryData.cockroachSkipTurn !== true) return [];
  return [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "cockroachSkipTurn",
      value: false,
      sourceAbilityId: trigger.abilityId
    },
    {
      type: "SKIP_MAIN_MOVE",
      racerInstanceId: owner.instanceId,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const cocoonStart: AbilityHandler = ({ owner, trigger, track }) => [
  warp(
    owner.instanceId,
    Math.min(15, Math.max(0, track.finishPosition - 1)),
    trigger.abilityId
  )
];

export const cocoonHold: AbilityHandler = ({ owner, trigger }) => [
  {
    type: "SKIP_MAIN_MOVE",
    racerInstanceId: owner.instanceId,
    sourceAbilityId: trigger.abilityId
  }
];

export const cocoonPassed: AbilityHandler = ({ owner, trigger, event }) => {
  if (asString(event.data.passedRacerId) !== owner.instanceId) return [];
  return [move(owner.instanceId, 4, trigger.abilityId)];
};

export const conchStart: AbilityHandler = ({
  owner,
  trigger,
  track,
  random
}) => [
  warp(
    owner.instanceId,
    Math.min(random.rollDie(8), Math.max(0, track.finishPosition - 1)),
    trigger.abilityId
  )
];

export const conjurerReroll: AbilityHandler = ({
  owner,
  trigger,
  event,
  random
}) => {
  if (rollingRacerId(event) !== owner.instanceId) return [];
  if (owner.temporaryData.conjurerRerolled === true) return [];
  return [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "conjurerRerolled",
      value: true,
      sourceAbilityId: trigger.abilityId
    },
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount: random.rollDie(6),
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const conjurerReset: AbilityHandler = ({ owner, trigger }) => [
  {
    type: "SET_TEMPORARY_DATA",
    racerInstanceId: owner.instanceId,
    key: "conjurerRerolled",
    value: false,
    sourceAbilityId: trigger.abilityId
  }
];

export const copTicket: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (asString(event.data.passedRacerId) !== owner.instanceId) return [];
  const passerId = asString(event.data.racerId);
  if (!passerId || passerId === owner.instanceId) return [];
  const passer = activeRacers(state).find(
    (racer) => racer.instanceId === passerId
  );
  if (!passer) return [];
  return [
    {
      type: "ADJUST_PLAYER_COUNTER",
      playerId: passer.ownerId,
      key: "speeding_ticket",
      amount: 1,
      sourceAbilityId: trigger.abilityId
    },
    warp(owner.instanceId, Math.max(0, passer.position - 1), trigger.abilityId)
  ];
};

export const copTicketPenalty: AbilityHandler = ({ trigger, event, state }) => {
  const targetRacerInstanceId = asString(event.data.targetRacerId);
  if (!targetRacerInstanceId) return [];
  const target = state.currentRace?.racers.find(
    (racer) => racer.instanceId === targetRacerInstanceId
  );
  if (!target) return [];
  const tickets = playerCounter(state, target.ownerId, "speeding_ticket");
  if (tickets <= 0) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: targetRacerInstanceId,
      amount: -tickets,
      sourceAbilityId: trigger.abilityId,
      duration: "TURN"
    }
  ];
};

export const cowgirlAdvance: AbilityHandler = ({ owner, trigger, event }) => {
  if (asNumber(event.data.roll) !== 2) return [];
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const coyoteShare: AbilityHandler = ({ owner, trigger, state }) => {
  if (playerCounter(state, owner.ownerId, "food") > 5) return [];
  return [
    {
      type: "ADJUST_PLAYER_COUNTER",
      playerId: owner.ownerId,
      key: "food",
      amount: 1,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const coyoteMarked: AbilityHandler = ({ owner, trigger, state }) => {
  if (playerCounter(state, owner.ownerId, "food") <= 0) return [];
  return [
    {
      type: "ADJUST_PLAYER_COUNTER",
      playerId: owner.ownerId,
      key: "food",
      amount: -1,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const cricketD4PlusTwo: AbilityHandler = ({ owner, trigger, random }) =>
  advanceInstead(owner.instanceId, random.rollDie(4) + 2, trigger.abilityId);

export const crocodileChomp: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  return [
    eliminate(other.instanceId, trigger.abilityId),
    move(owner.instanceId, random.rollDie(6), trigger.abilityId)
  ];
};

export const crusaderBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = random.rollDie(6);
  const defender = random.rollDie(6);
  if (attacker > defender) {
    return [
      {
        type: "AWARD_POINTS",
        playerId: owner.ownerId,
        points: 1,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  if (attacker < defender) {
    return [
      {
        type: "AWARD_POINTS",
        playerId: other.ownerId,
        points: 1,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  return [];
};

export const cthulhuExtraFinish: AbilityHandler = ({
  owner,
  trigger,
  event,
  track
}) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  if (asNumber(event.data.position) !== track.finishPosition - 1) return [];
  if (owner.temporaryData.cthulhuExtraFinishDone === true) return [];
  return [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "cthulhuExtraFinishDone",
      value: true,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const cthulhuAwaken: AbilityHandler = ({ owner, trigger, event }) => {
  if (asString(event.data.racerId) === owner.instanceId) return [];
  if (owner.temporaryData.cthulhuAwakened === true) return [];
  return [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "cthulhuAwakened",
      value: true,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const cthulhuAdvance: AbilityHandler = ({ owner, trigger }) => {
  if (owner.temporaryData.cthulhuAwakened !== true) return [];
  return advanceInstead(owner.instanceId, 6, trigger.abilityId);
};

export const cultistExactFinish: AbilityHandler = () => [];

export const cupidShare: AbilityHandler = ({ owner, trigger, event, state }) => {
  const racerIds = asStringArray(event.data.racerIds);
  const racers = activeRacers(state).filter((racer) =>
    racerIds.includes(racer.instanceId)
  );
  if (
    !racers.some((racer) => isMale(racer.racerId)) ||
    !racers.some((racer) => !isMale(racer.racerId))
  ) {
    return [];
  }
  return [move(owner.instanceId, 5, trigger.abilityId)];
};

export const cyborgAlternate: AbilityHandler = ({ owner, trigger, random }) => {
  const turn = (asNumber(owner.temporaryData.cyborgTurn) ?? 0) + 1;
  const amount = turn % 2 === 1 ? Math.max(0, random.rollDie(6) - 1) : 4;
  return [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "cyborgTurn",
      value: turn,
      sourceAbilityId: trigger.abilityId
    },
    ...advanceInstead(owner.instanceId, amount, trigger.abilityId)
  ];
};

export const cyclopsOnes: AbilityHandler = ({ owner, trigger, event }) => {
  const roll = asNumber(event.data.roll);
  if (roll === undefined) return [];
  if (rollingRacerId(event) === owner.instanceId) {
    return [
      {
        type: "SET_MAIN_MOVE_AMOUNT",
        racerInstanceId: owner.instanceId,
        amount: roll === 1 ? 7 : 0,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  if (roll === 1) return [move(owner.instanceId, 7, trigger.abilityId)];
  return [];
};

export const dalmatianTotal: AbilityHandler = ({
  owner,
  trigger,
  track,
  random
}) => {
  const total =
    (asNumber(owner.temporaryData.dalmatianTotal) ?? 0) +
    random.rollDie(20) +
    random.rollDie(20);
  const effects: AbilityEffect[] = [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "dalmatianTotal",
      value: total,
      sourceAbilityId: trigger.abilityId
    }
  ];
  if (total >= 101) {
    effects.push(warp(owner.instanceId, track.finishPosition, trigger.abilityId));
    return effects;
  }
  effects.push(...advanceInstead(owner.instanceId, 0, trigger.abilityId));
  return effects;
};

export const dameShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track
}) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.some((racer) => isMale(racer.racerId))) {
    return [
      warp(
        owner.instanceId,
        nextMarkedSpace(owner.position, track.finishPosition),
        trigger.abilityId
      )
    ];
  }
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const dancingHutGuess: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random
}) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.length === 0) return [];

  const requested = asString(trigger.parameters.targetPlayerId);
  const options = state.players
    .filter((player) => player.id !== owner.ownerId)
    .map((player) => player.id);
  if (!requested || !options.includes(requested)) {
    return [
      {
        type: "REQUEST_DECISION",
        playerId: owner.ownerId,
        prompt: "Choose the player who guesses a number.",
        options,
        sourceAbilityId: trigger.abilityId,
        parameterName: "targetPlayerId",
        valueType: "string"
      }
    ];
  }

  const roll = random.rollDie(6);
  /* The chosen player's guess is not a persisted choice; simulate it. */
  const guess = random.rollDie(6);
  const target = others.find((racer) => racer.ownerId === requested) ?? others[0]!;
  if (guess === roll) {
    return [move(target.instanceId, roll, trigger.abilityId)];
  }
  return [move(owner.instanceId, roll, trigger.abilityId)];
};

export const daredevilD4: AbilityHandler = ({ owner, trigger, random }) =>
  advanceInstead(owner.instanceId, random.rollDie(4), trigger.abilityId);

export const daredevilBonus: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  const placement = state.currentRace?.placements.find(
    (entry) => entry.racerInstanceId === owner.instanceId
  );
  if (!placement) return [];
  /* Placement already pays once at race end; this adds the other two shares. */
  return [
    {
      type: "AWARD_POINTS",
      playerId: owner.ownerId,
      points: placement.pointsAwarded * 2,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const darkElfD12: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(12);
  return advanceInstead(
    owner.instanceId,
    roll % 2 === 1 ? roll : 0,
    trigger.abilityId
  );
};

export const dealerDiscard: AbilityHandler = ({ owner, trigger, random }) => {
  /* Racer costs are not modelled; a discarded card is worth 1–3. */
  const cost = random.rollDie(3);
  return advanceInstead(owner.instanceId, cost * 2, trigger.abilityId);
};

export const deathWormBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = random.rollDie(6);
  const defender = random.rollDie(6);
  if (attacker > defender) {
    return [
      eliminate(other.instanceId, trigger.abilityId),
      move(owner.instanceId, 3, trigger.abilityId)
    ];
  }
  if (attacker < defender) {
    return [move(other.instanceId, 3, trigger.abilityId)];
  }
  return [];
};