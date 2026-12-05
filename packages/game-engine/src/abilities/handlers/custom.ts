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
  movementType: "POWER_MOVE" | "PULL" | "PUSH" = "POWER_MOVE",
): AbilityEffect {
  return {
    type: "MOVE_RACER",
    racerInstanceId,
    amount,
    movementType,
    sourceAbilityId,
    countsAsMove: true,
    countsForPassing: amount > 0,
    triggersOnStop: true,
  };
}

function warp(
  racerInstanceId: string,
  toPosition: number,
  sourceAbilityId: string,
): AbilityEffect {
  return {
    type: "WARP_RACER",
    racerInstanceId,
    toPosition,
    sourceAbilityId,
    triggersOnStop: true,
  };
}

function eliminate(
  racerInstanceId: string,
  sourceAbilityId: string,
): AbilityEffect {
  return {
    type: "ELIMINATE_RACER",
    racerInstanceId,
    sourceAbilityId,
  };
}

function advanceInstead(
  ownerRacerId: string,
  amount: number,
  sourceAbilityId: string,
): AbilityEffect[] {
  return [
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: ownerRacerId,
      amount,
      sourceAbilityId,
    },
    {
      type: "SKIP_ROLL",
      racerInstanceId: ownerRacerId,
      sourceAbilityId,
    },
  ];
}

function activeRacers(state: { currentRace?: RaceState | null }) {
  return (
    state.currentRace?.racers.filter(
      (racer) => !racer.eliminated && !racer.finished,
    ) ?? []
  );
}

function counterList(state: { currentRace?: RaceState | null }) {
  return state.currentRace?.boardCounters ?? [];
}

function sameSpaceRacers(
  state: { currentRace?: RaceState | null },
  racerInstanceId: string,
  position: number,
) {
  return (
    state.currentRace?.racers.filter(
      (racer) =>
        racer.instanceId !== racerInstanceId &&
        !racer.eliminated &&
        !racer.finished &&
        racer.position === position,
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
  "death_worm",
  "delivery_woman",
  "duchess",
  "dudette",
  "elpis",
  "fairy",
  "farm_girl",
  "gaia",
  "geisha",
  "grandma",
  "harpy",
  "helen_of_troy",
  // Pages 21–30. Names and card text identify these as female; every other
  // custom racer defaults to male for the male/female checks.
  "lady",
  "ladybug",
  "lamia",
  "mania",
  "medusa",
  "mermaid",
  "mora",
  "mother_nature",
  "muse",
  "nightmare",
  "nike",
  "nun",
  "nymph",
  "nyx",
  "oni",
  "pandora",
  "princess",
]);

function isMale(racerId: string): boolean {
  return !NON_MALE_RACER_IDS.has(racerId);
}

function rollingRacerId(event: {
  data: Record<string, unknown>;
}): string | undefined {
  return asString(event.data.rollerRacerId) ?? asString(event.data.racerId);
}

function sharers(
  state: { currentRace?: RaceState | null },
  ownerRacerId: string,
  event: { data: Record<string, unknown> },
) {
  const racerIds = asStringArray(event.data.racerIds);
  return activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== ownerRacerId && racerIds.includes(racer.instanceId),
  );
}

function playerCounter(
  state: { players: Array<{ id: string; counters?: Record<string, number> }> },
  playerId: string,
  key: string,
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
  move(owner.instanceId, -6, trigger.abilityId),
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
      duration: "TURN",
    },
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
      duration: "TURN",
    },
  ];
};

export const acrobatMoveToClosest: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
}) => {
  const racerPositions = activeRacers(state)
    .filter(
      (racer) =>
        racer.instanceId !== owner.instanceId &&
        racer.position > owner.position,
    )
    .map((racer) => racer.position);
  const counterPositions = counterList(state)
    .filter((counter) => counter.position > owner.position)
    .map((counter) => counter.position);
  const pointPositions = track.spaces
    .filter((space) => space.index > owner.position && space.type === "STAR")
    .map((space) => space.index);
  const candidates = [
    ...racerPositions,
    ...counterPositions,
    ...pointPositions,
  ];
  if (candidates.length === 0) return [];
  return [warp(owner.instanceId, Math.min(...candidates), trigger.abilityId)];
};

export const adventurerRollD12: AbilityHandler = ({
  owner,
  trigger,
  track,
  random,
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
        sourceAbilityId: trigger.abilityId,
      },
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
        sourceAbilityId: trigger.abilityId,
      },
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
      valueType: "string",
    },
  ];
};

export const airElementalPlace: AbilityHandler = ({
  owner,
  trigger,
  track,
}) => {
  const positions = [6, 22].filter(
    (position) => position < track.finishPosition,
  );
  return positions.map((position, index) => ({
    type: "PLACE_COUNTER" as const,
    kind: "air_elemental",
    position,
    sourceAbilityId: trigger.abilityId,
    ownerId: owner.ownerId,
    ownerRacerId: owner.instanceId,
    data: { order: index + 1 },
  }));
};

export const airElementalTrap: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerId = asString(event.data.racerId);
  if (!racerId || racerId === owner.instanceId) return [];
  const position = asNumber(event.data.position);
  if (position === undefined) return [];
  const counter = counterList(state).find(
    (candidate) =>
      candidate.kind === "air_elemental" && candidate.position === position,
  );
  if (!counter) return [];
  const order = asNumber(counter.data?.order) ?? 1;
  return [warp(racerId, order === 1 ? 0 : 15, trigger.abilityId)];
};

export const alienGather: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
}) => {
  const destination = Math.min(owner.position + 1, track.finishPosition);
  return activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => warp(racer.instanceId, destination, trigger.abilityId));
};

export const alligatorChomp: AbilityHandler = ({
  owner,
  trigger,
  event,
  random,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const otherId = racerIds.find((racerId) => racerId !== owner.instanceId);
  if (!otherId) return [];
  return [
    eliminate(otherId, trigger.abilityId),
    move(owner.instanceId, random.rollDie(4), trigger.abilityId),
  ];
};

export const allosaurusFollowFour: AbilityHandler = ({
  owner,
  trigger,
  event,
}) => {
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
  state,
}) => {
  const requested = asString(trigger.parameters.targetRacerId);
  const candidates = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      Math.abs(racer.position - owner.position) === 1,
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
      valueType: "string",
    },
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
      sourceAbilityId: trigger.abilityId,
    },
    ...advanceInstead(owner.instanceId, Math.min(turn, 5), trigger.abilityId),
  ];
};

export const angelPlaceAuras: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
}) => {
  const occupied = new Set(
    counterList(state).map((counter) => counter.position),
  );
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
    data: { order: index + 1 },
  }));
};

export const angelAuraTrigger: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || position === undefined) return [];
  const counter = counterList(state).find(
    (candidate) =>
      candidate.kind === "angel_aura" && candidate.position === position,
  );
  if (!counter) return [];
  return [
    {
      type: "REMOVE_COUNTER",
      counterId: counter.id,
      sourceAbilityId: trigger.abilityId,
    },
    move(racerId, racerId === owner.instanceId ? 2 : 1, trigger.abilityId),
  ];
};

export const antRollD4PlusOne: AbilityHandler = ({
  owner,
  trigger,
  random,
}) => {
  const amount = random.rollDie(4) + 1;
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};

export const apparitionAdvancePerRacer: AbilityHandler = ({
  owner,
  trigger,
  state,
}) => {
  const racersAhead = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId && racer.position > owner.position,
  ).length;
  if (racersAhead === 0) return [];
  return [move(owner.instanceId, racersAhead, trigger.abilityId)];
};

export const archerDestroyThreeAhead: AbilityHandler = ({
  owner,
  trigger,
  state,
}) => {
  const requested = asString(trigger.parameters.targetRacerId);
  const candidates = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      racer.position === owner.position + 3,
  );
  if (candidates.length === 0) return [];
  const targetId =
    requested && candidates.some((racer) => racer.instanceId === requested)
      ? requested
      : candidates.length === 1
        ? candidates[0]!.instanceId
        : undefined;
  if (!targetId) {
    return [
      {
        type: "REQUEST_DECISION",
        playerId: owner.ownerId,
        prompt: "Choose a racer exactly three spaces ahead.",
        options: candidates.map((racer) => racer.instanceId),
        sourceAbilityId: trigger.abilityId,
        parameterName: "targetRacerId",
        valueType: "string",
      },
    ];
  }
  return [
    eliminate(targetId, trigger.abilityId),
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const archivistRollD10: AbilityHandler = ({
  owner,
  trigger,
  random,
}) => {
  const roll = random.rollDie(10);
  return advanceInstead(
    owner.instanceId,
    roll >= 9 ? 0 : roll,
    trigger.abilityId,
  );
};

export const argusLoseCrowdedTurn: AbilityHandler = ({
  owner,
  trigger,
  state,
}) => {
  const sharing = sameSpaceRacers(
    state,
    owner.instanceId,
    owner.position,
  ).length;
  if (sharing < 2) return [];
  return [
    {
      type: "SKIP_MAIN_MOVE",
      racerInstanceId: owner.instanceId,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const argusBlockPassing: AbilityHandler = () => [];

export const aristocratStartPoints: AbilityHandler = ({ owner, trigger }) => [
  {
    type: "AWARD_POINTS",
    playerId: owner.ownerId,
    points: 5,
    sourceAbilityId: trigger.abilityId,
  },
];

export const aristocratSharePenalty: AbilityHandler = ({
  owner,
  trigger,
  event,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  return [
    {
      type: "REMOVE_POINTS",
      playerId: owner.ownerId,
      points: 1,
      sourceAbilityId: trigger.abilityId,
    },
    move(owner.instanceId, -1, trigger.abilityId),
  ];
};

export const armadilloImmune: AbilityHandler = () => [];

export const armadilloShareAdvance: AbilityHandler = ({
  owner,
  trigger,
  event,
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
      valueType: "string",
    },
  ];
};

export const astronautRoll3D20: AbilityHandler = ({
  owner,
  trigger,
  random,
}) => {
  const turn = (asNumber(owner.temporaryData.astronautTurn) ?? 0) + 1;
  const amount = random.rollDie(20) + random.rollDie(20) + random.rollDie(20);
  return [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "astronautTurn",
      value: turn,
      sourceAbilityId: trigger.abilityId,
    },
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "astronautNoPlace",
      value: turn <= 2,
      sourceAbilityId: trigger.abilityId,
    },
    ...advanceInstead(owner.instanceId, amount, trigger.abilityId),
  ];
};

export const atlasStartAt22: AbilityHandler = ({ owner, trigger, track }) => [
  warp(
    owner.instanceId,
    Math.min(22, Math.max(0, track.finishPosition - 1)),
    trigger.abilityId,
  ),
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
    sourceAbilityId: trigger.abilityId,
  },
];

export const bakerShareFood: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const player = state.players.find(
    (candidate) => candidate.id === owner.ownerId,
  );
  if ((player?.counters?.food ?? 0) <= 0) return [];
  return [
    {
      type: "ADJUST_PLAYER_COUNTER",
      playerId: owner.ownerId,
      key: "food",
      amount: -1,
      sourceAbilityId: trigger.abilityId,
    },
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const bakerMarkedGiveFood: AbilityHandler = ({
  owner,
  trigger,
  state,
}) => {
  const player = state.players.find(
    (candidate) => candidate.id === owner.ownerId,
  );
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
        sourceAbilityId: trigger.abilityId,
      },
      {
        type: "ADJUST_PLAYER_COUNTER",
        playerId: requested,
        key: "food",
        amount: 1,
        sourceAbilityId: trigger.abilityId,
      },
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
      valueType: "string",
    },
  ];
};

export const bansheeMoveBehind: AbilityHandler = ({
  owner,
  trigger,
  state,
}) => {
  const requested = asString(trigger.parameters.targetRacerId);
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.instanceId);
  if (options.length === 0) return [];
  if (requested && options.includes(requested)) {
    return [
      warp(requested, Math.max(0, owner.position - 1), trigger.abilityId),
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
      valueType: "string",
    },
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
    sourceAbilityId: trigger.abilityId,
  },
  move(owner.instanceId, 1, trigger.abilityId),
];

export const baronSharePenalty: AbilityHandler = ({
  owner,
  trigger,
  event,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  return [
    {
      type: "REMOVE_POINTS",
      playerId: owner.ownerId,
      points: 1,
      sourceAbilityId: trigger.abilityId,
    },
    move(owner.instanceId, -1, trigger.abilityId),
  ];
};

export const baronetMarkedPenalty: AbilityHandler = ({ owner, trigger }) => [
  {
    type: "REMOVE_POINTS",
    playerId: owner.ownerId,
    points: 1,
    sourceAbilityId: trigger.abilityId,
  },
  move(owner.instanceId, -1, trigger.abilityId),
];

export const baronetShareGain: AbilityHandler = ({ owner, trigger, event }) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  return [
    {
      type: "AWARD_POINTS",
      playerId: owner.ownerId,
      points: 1,
      sourceAbilityId: trigger.abilityId,
    },
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const basiliskDestroySharers: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const destroyable = activeRacers(state).filter(
    (racer) =>
      racerIds.includes(racer.instanceId) &&
      racer.instanceId !== owner.instanceId &&
      racer.racerId !== "armadillo",
  );
  if (destroyable.length === 0) return [];
  return [
    ...destroyable.map((racer) =>
      eliminate(racer.instanceId, trigger.abilityId),
    ),
    move(owner.instanceId, destroyable.length * 5, trigger.abilityId),
  ];
};

export const bearPlaceFood: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
}) => {
  const available: number[] = [];
  const occupied = new Set(
    counterList(state).map((counter) => counter.position),
  );
  for (let position = 1; position < track.finishPosition; position += 1) {
    if (!occupied.has(position)) available.push(position);
  }
  const count = Math.min(12, available.length);
  const positions: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const position =
      available[
        Math.min(
          available.length - 1,
          Math.floor((index * available.length) / count),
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
    ownerRacerId: owner.instanceId,
  }));
};

export const bearFoodPickup: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || position === undefined) return [];
  const stopped = state.currentRace?.racers.find(
    (candidate) => candidate.instanceId === racerId,
  );
  if (!stopped) return [];
  const counter = counterList(state).find(
    (candidate) =>
      candidate.kind === "bear_food" && candidate.position === position,
  );
  if (!counter) return [];
  const effects: AbilityEffect[] = [
    {
      type: "REMOVE_COUNTER",
      counterId: counter.id,
      sourceAbilityId: trigger.abilityId,
    },
  ];
  if (stopped.ownerId === owner.ownerId) {
    effects.push({
      type: "ADJUST_PLAYER_COUNTER",
      playerId: owner.ownerId,
      key: "food",
      amount: 1,
      sourceAbilityId: trigger.abilityId,
    });
  }
  return effects;
};

export const beetleRollD4: AbilityHandler = ({
  owner,
  trigger,
  event,
  random,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  return [move(owner.instanceId, random.rollDie(4), trigger.abilityId)];
};

export const behemothRollD10MinusOne: AbilityHandler = ({
  owner,
  trigger,
  random,
}) => {
  const amount = Math.max(0, random.rollDie(10) - 1);
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};

export const beipiaosaurusFollowTwo: AbilityHandler = ({
  owner,
  trigger,
  event,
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
  track,
}) => {
  const destination = Math.min(15, Math.max(0, track.finishPosition - 1));
  return activeRacers(state)
    .filter(
      (racer) => racer.instanceId !== owner.instanceId && racer.position === 0,
    )
    .map((racer) => warp(racer.instanceId, destination, trigger.abilityId));
};

export const birdsStartOnD12: AbilityHandler = ({
  owner,
  trigger,
  track,
  random,
}) => {
  const roll = random.rollDie(12);
  return [
    warp(
      owner.instanceId,
      Math.min(roll, Math.max(0, track.finishPosition - 1)),
      trigger.abilityId,
    ),
  ];
};

export const blobPlaceCounter: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const others = activeRacers(state).filter(
    (racer) =>
      racerIds.includes(racer.instanceId) &&
      racer.instanceId !== owner.instanceId,
  );
  if (others.length === 0) return [];

  const existing = counterList(state).filter(
    (counter) =>
      counter.kind === "blob" && counter.ownerRacerId === owner.instanceId,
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
      ownerRacerId: owner.instanceId,
    });
    occupied.add(position);
    count += 1;
  }

  if (count >= 5) {
    effects.push(
      warp(owner.instanceId, track.finishPosition, trigger.abilityId),
    );
  }
  return effects;
};

export const bouncerPushOrRoll: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const other = activeRacers(state).find(
    (racer) =>
      racerIds.includes(racer.instanceId) &&
      racer.instanceId !== owner.instanceId,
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
        valueType: "string",
      },
    ];
  }
  const amount = mode === "ROLL_D6" ? random.rollDie(6) : 3;
  return [move(other.instanceId, -amount, trigger.abilityId)];
};

export const bountyHunterChoose: AbilityHandler = ({
  owner,
  trigger,
  state,
}) => {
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
        sourceAbilityId: trigger.abilityId,
      },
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
      valueType: "string",
    },
  ];
};

export const bountyHunterClaim: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const targetPlayerId = asString(owner.temporaryData.bountyTargetPlayerId);
  if (!targetPlayerId) return [];
  const target = activeRacers(state).find(
    (racer) =>
      racerIds.includes(racer.instanceId) &&
      racer.instanceId !== owner.instanceId &&
      racer.ownerId === targetPlayerId,
  );
  if (!target) return [];
  return [
    warp(owner.instanceId, track.finishPosition, trigger.abilityId),
    warp(target.instanceId, 0, trigger.abilityId),
  ];
};

export const brideShareSpace: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const others = activeRacers(state).filter(
    (racer) =>
      racerIds.includes(racer.instanceId) &&
      racer.instanceId !== owner.instanceId,
  );
  if (others.some((racer) => isMale(racer.racerId))) {
    return [
      warp(
        owner.instanceId,
        Math.min(15, Math.max(0, track.finishPosition - 1)),
        trigger.abilityId,
      ),
    ];
  }
  return [move(owner.instanceId, 2, trigger.abilityId)];
};

export const brownieStepToEight: AbilityHandler = ({
  owner,
  trigger,
  track,
}) => {
  const amount =
    owner.position >= 7
      ? Math.max(0, track.finishPosition - owner.position)
      : 1;
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};

export const bunyipPushBackThree: AbilityHandler = ({
  owner,
  trigger,
  state,
}) =>
  activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => move(racer.instanceId, -3, trigger.abilityId, "PUSH"));

export const burningManStartAtEight: AbilityHandler = ({
  owner,
  trigger,
  track,
}) => [
  warp(
    owner.instanceId,
    Math.min(8, Math.max(0, track.finishPosition - 1)),
    trigger.abilityId,
  ),
];

export const burningManLoseRace: AbilityHandler = ({
  owner,
  trigger,
  event,
}) => {
  const passerId = asString(event.data.racerId);
  const passedId = asString(event.data.passedRacerId);
  if (
    passedId !== owner.instanceId ||
    !passerId ||
    passerId === owner.instanceId
  ) {
    return [];
  }
  return [eliminate(owner.instanceId, trigger.abilityId)];
};

export const butcherShareSpace: AbilityHandler = ({
  owner,
  trigger,
  event,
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
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const butterflyRollD4PlusThree: AbilityHandler = ({
  owner,
  trigger,
  random,
}) => {
  const amount = random.rollDie(4) + 3;
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};
export const caterpillarConditional: AbilityHandler = ({
  owner,
  trigger,
  random,
}) => {
  if (owner.position < 15) return [];
  return advanceInstead(
    owner.instanceId,
    random.rollDie(4) + 3,
    trigger.abilityId,
  );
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
  return advanceInstead(
    owner.instanceId,
    Math.floor(roll / 2),
    trigger.abilityId,
  );
};

export const chameleonCopy: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  const candidates = activeRacers(state).filter(
    (racer) => racer.instanceId !== owner.instanceId,
  );
  if (candidates.length === 0) return [];

  const storedPicks = asStringArray(owner.temporaryData.chameleonPicks);
  const stored = candidates.filter((racer) =>
    storedPicks.includes(racer.instanceId),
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
              sourceAbilityId: trigger.abilityId,
            },
          ]),
      {
        type: "REQUEST_DECISION",
        playerId: owner.ownerId,
        prompt: "Choose which drawn racer ability Chameleon copies.",
        options: picks.map((racer) => racer.instanceId),
        sourceAbilityId: trigger.abilityId,
        parameterName: "targetRacerId",
        valueType: "string",
      },
    ];
  }

  const abilityIds = ABILITY_DEFINITIONS.filter(
    (definition) =>
      definition.racerId === chosen.racerId &&
      definition.timing !== "before_race" &&
      definition.handler !== "copy_lead_ability",
  ).map((definition) => definition.id);
  if (abilityIds.length === 0) return [];
  return [
    {
      type: "SET_ACTIVE_ABILITIES",
      racerInstanceId: owner.instanceId,
      abilityIds,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const chaosRotate: AbilityHandler = ({ trigger }) => [
  { type: "ROTATE_RACER_OWNERS", sourceAbilityId: trigger.abilityId },
];

export const chefPlaceFood: AbilityHandler = ({ owner, trigger }) => [
  {
    type: "ADJUST_PLAYER_COUNTER",
    playerId: owner.ownerId,
    key: "food",
    amount: 10,
    sourceAbilityId: trigger.abilityId,
  },
];

export const chefShareFood: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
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
      sourceAbilityId: trigger.abilityId,
    },
    {
      type: "ADJUST_PLAYER_COUNTER",
      playerId: other.ownerId,
      key: "food",
      amount: 1,
      sourceAbilityId: trigger.abilityId,
    },
    move(owner.instanceId, 1, trigger.abilityId),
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
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const chiefRerollTwo: AbilityHandler = ({
  owner,
  trigger,
  event,
  random,
}) => {
  if (rollingRacerId(event) !== owner.instanceId) return [];
  if (asNumber(event.data.roll) !== 2) return [];
  return [
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount: random.rollDie(6),
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const chickenRollD8: AbilityHandler = ({ owner, trigger, random }) =>
  advanceInstead(owner.instanceId, random.rollDie(8), trigger.abilityId);

export const chickenShareBack: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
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
    sourceAbilityId: trigger.abilityId,
  }));

export const chihuahuaShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const other = sharers(state, owner.instanceId, event).find(
    (racer) => playerCounter(state, racer.ownerId, "ankle") > 0,
  );
  if (!other) return [];
  return [
    eliminate(other.instanceId, trigger.abilityId),
    {
      type: "ADJUST_PLAYER_COUNTER",
      playerId: other.ownerId,
      key: "ankle",
      amount: -1,
      sourceAbilityId: trigger.abilityId,
    },
    move(owner.instanceId, 6, trigger.abilityId),
  ];
};

export const chimeraBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = random.rollDie(10);
  const defender = random.rollDie(6);
  if (attacker > defender)
    return [move(owner.instanceId, 3, trigger.abilityId)];
  if (attacker < defender) {
    return [
      move(owner.instanceId, -3, trigger.abilityId),
      move(other.instanceId, 3, trigger.abilityId),
    ];
  }
  return [];
};

export const chineseDragonMove: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
}) => {
  const targetPosition = Math.min(12, Math.max(0, track.finishPosition - 1));
  const options = activeRacers(state)
    .filter(
      (racer) =>
        racer.instanceId !== owner.instanceId &&
        racer.position !== targetPosition,
    )
    .map((racer) => racer.instanceId);
  if (options.length === 0) return [];
  const requested = asString(trigger.parameters.targetRacerId);
  if (requested && options.includes(requested)) {
    return [
      warp(requested, targetPosition, trigger.abilityId),
      {
        type: "SKIP_MAIN_MOVE",
        racerInstanceId: owner.instanceId,
        sourceAbilityId: trigger.abilityId,
      },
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
      valueType: "string",
    },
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
    sourceAbilityId: trigger.abilityId,
  },
  move(owner.instanceId, -1, trigger.abilityId),
];

export const cicadaAdvance: AbilityHandler = ({ owner, trigger, track }) => {
  if (track.finishPosition - owner.position < 16) return [];
  return [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "cicadaSkipTurns",
      value: 4,
      sourceAbilityId: trigger.abilityId,
    },
    ...advanceInstead(owner.instanceId, 15, trigger.abilityId),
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
      sourceAbilityId: trigger.abilityId,
    },
    {
      type: "SKIP_MAIN_MOVE",
      racerInstanceId: owner.instanceId,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const clericShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const otherRacers = sharers(state, owner.instanceId, event);
  if (otherRacers.length < 2) return [];

  const effects: AbilityEffect[] = [
    move(owner.instanceId, 10, trigger.abilityId),
  ];
  const requested = asString(trigger.parameters.targetRacerId);
  const chosen = otherRacers.find((racer) => racer.instanceId === requested);
  const target =
    chosen ?? (otherRacers.length === 1 ? otherRacers[0] : undefined);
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
    valueType: "string",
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
    data: { index },
  }));

export const cloneRoll: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
  random,
}) => {
  const clones = counterList(state).filter(
    (counter) =>
      counter.kind === "clone" && counter.ownerRacerId === owner.instanceId,
  );
  if (clones.length === 0) return [];

  const effects: AbilityEffect[] = [];
  for (const clone of clones) {
    const roll = random.rollDie(6);
    if (clone.position + roll >= track.finishPosition) {
      effects.push({
        type: "REMOVE_COUNTER",
        counterId: clone.id,
        sourceAbilityId: trigger.abilityId,
      });
      effects.push(move(owner.instanceId, 5, trigger.abilityId));
    } else {
      effects.push({
        type: "MOVE_COUNTER",
        counterId: clone.id,
        amount: roll,
        sourceAbilityId: trigger.abilityId,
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
        sourceAbilityId: trigger.abilityId,
      },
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
      valueType: "string",
    },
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
      sourceAbilityId: trigger.abilityId,
    },
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const cobraDestroyTwoAhead: AbilityHandler = ({
  owner,
  trigger,
  state,
}) => {
  const candidates = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      racer.position === owner.position + 2,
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
        valueType: "string",
      },
    ];
  }
  return [
    eliminate(target.instanceId, trigger.abilityId),
    /* Replacement costs are not modelled; use a representative cost of 3. */
    move(owner.instanceId, 3, trigger.abilityId),
  ];
};

export const cockroachRoll: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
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
      sourceAbilityId: trigger.abilityId,
    },
    move(owner.instanceId, roll, trigger.abilityId),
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
      sourceAbilityId: trigger.abilityId,
    },
    {
      type: "SKIP_MAIN_MOVE",
      racerInstanceId: owner.instanceId,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const cocoonStart: AbilityHandler = ({ owner, trigger, track }) => [
  warp(
    owner.instanceId,
    Math.min(15, Math.max(0, track.finishPosition - 1)),
    trigger.abilityId,
  ),
];

export const cocoonHold: AbilityHandler = ({ owner, trigger }) => [
  {
    type: "SKIP_MAIN_MOVE",
    racerInstanceId: owner.instanceId,
    sourceAbilityId: trigger.abilityId,
  },
];

export const cocoonPassed: AbilityHandler = ({ owner, trigger, event }) => {
  if (asString(event.data.passedRacerId) !== owner.instanceId) return [];
  return [move(owner.instanceId, 4, trigger.abilityId)];
};

export const conchStart: AbilityHandler = ({
  owner,
  trigger,
  track,
  random,
}) => [
  warp(
    owner.instanceId,
    Math.min(random.rollDie(8), Math.max(0, track.finishPosition - 1)),
    trigger.abilityId,
  ),
];

export const conjurerReroll: AbilityHandler = ({
  owner,
  trigger,
  event,
  random,
}) => {
  if (rollingRacerId(event) !== owner.instanceId) return [];
  if (owner.temporaryData.conjurerRerolled === true) return [];
  return [
    {
      type: "SET_TEMPORARY_DATA",
      racerInstanceId: owner.instanceId,
      key: "conjurerRerolled",
      value: true,
      sourceAbilityId: trigger.abilityId,
    },
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount: random.rollDie(6),
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const conjurerReset: AbilityHandler = ({ owner, trigger }) => [
  {
    type: "SET_TEMPORARY_DATA",
    racerInstanceId: owner.instanceId,
    key: "conjurerRerolled",
    value: false,
    sourceAbilityId: trigger.abilityId,
  },
];

export const copTicket: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (asString(event.data.passedRacerId) !== owner.instanceId) return [];
  const passerId = asString(event.data.racerId);
  if (!passerId || passerId === owner.instanceId) return [];
  const passer = activeRacers(state).find(
    (racer) => racer.instanceId === passerId,
  );
  if (!passer) return [];
  return [
    {
      type: "ADJUST_PLAYER_COUNTER",
      playerId: passer.ownerId,
      key: "speeding_ticket",
      amount: 1,
      sourceAbilityId: trigger.abilityId,
    },
    warp(owner.instanceId, Math.max(0, passer.position - 1), trigger.abilityId),
  ];
};

export const copTicketPenalty: AbilityHandler = ({ trigger, event, state }) => {
  const targetRacerInstanceId = asString(event.data.targetRacerId);
  if (!targetRacerInstanceId) return [];
  const target = state.currentRace?.racers.find(
    (racer) => racer.instanceId === targetRacerInstanceId,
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
      duration: "TURN",
    },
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
      sourceAbilityId: trigger.abilityId,
    },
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
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const cricketD4PlusTwo: AbilityHandler = ({ owner, trigger, random }) =>
  advanceInstead(owner.instanceId, random.rollDie(4) + 2, trigger.abilityId);

export const crocodileChomp: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  return [
    eliminate(other.instanceId, trigger.abilityId),
    move(owner.instanceId, random.rollDie(6), trigger.abilityId),
  ];
};

export const crusaderBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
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
        sourceAbilityId: trigger.abilityId,
      },
    ];
  }
  if (attacker < defender) {
    return [
      {
        type: "AWARD_POINTS",
        playerId: other.ownerId,
        points: 1,
        sourceAbilityId: trigger.abilityId,
      },
    ];
  }
  return [];
};

export const cthulhuExtraFinish: AbilityHandler = ({
  owner,
  trigger,
  event,
  track,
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
      sourceAbilityId: trigger.abilityId,
    },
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
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const cthulhuAdvance: AbilityHandler = ({ owner, trigger }) => {
  if (owner.temporaryData.cthulhuAwakened !== true) return [];
  return advanceInstead(owner.instanceId, 6, trigger.abilityId);
};

export const cultistExactFinish: AbilityHandler = () => [];

export const cupidShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  const racers = activeRacers(state).filter((racer) =>
    racerIds.includes(racer.instanceId),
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
      sourceAbilityId: trigger.abilityId,
    },
    ...advanceInstead(owner.instanceId, amount, trigger.abilityId),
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
        sourceAbilityId: trigger.abilityId,
      },
    ];
  }
  if (roll === 1) return [move(owner.instanceId, 7, trigger.abilityId)];
  return [];
};

export const dalmatianTotal: AbilityHandler = ({
  owner,
  trigger,
  track,
  random,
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
      sourceAbilityId: trigger.abilityId,
    },
  ];
  if (total >= 101) {
    effects.push(
      warp(owner.instanceId, track.finishPosition, trigger.abilityId),
    );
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
  track,
}) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.some((racer) => isMale(racer.racerId))) {
    return [
      warp(
        owner.instanceId,
        nextMarkedSpace(owner.position, track.finishPosition),
        trigger.abilityId,
      ),
    ];
  }
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const dancingHutGuess: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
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
        valueType: "string",
      },
    ];
  }

  const roll = random.rollDie(6);
  const guess = asNumber(trigger.parameters.guess);
  if (guess === undefined) {
    return [
      {
        type: "REQUEST_DECISION",
        playerId: requested,
        prompt: "Guess Dancing Hut's die number (1-6).",
        options: ["1", "2", "3", "4", "5", "6"],
        sourceAbilityId: trigger.abilityId,
        continuation: "DANCING_HUT_GUESS",
        parameterName: "guess",
        valueType: "number",
      },
    ];
  }
  const target =
    others.find((racer) => racer.ownerId === requested) ?? others[0]!;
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
  state,
}) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  const placement = state.currentRace?.placements.find(
    (entry) => entry.racerInstanceId === owner.instanceId,
  );
  if (!placement) return [];
  /* Placement already pays once at race end; this adds the other two shares. */
  return [
    {
      type: "AWARD_POINTS",
      playerId: owner.ownerId,
      points: placement.pointsAwarded * 2,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const darkElfD12: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(12);
  return advanceInstead(
    owner.instanceId,
    roll % 2 === 1 ? roll : 0,
    trigger.abilityId,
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
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = random.rollDie(6);
  const defender = random.rollDie(6);
  if (attacker > defender) {
    return [
      eliminate(other.instanceId, trigger.abilityId),
      move(owner.instanceId, 3, trigger.abilityId),
    ];
  }
  if (attacker < defender) {
    return [move(other.instanceId, 3, trigger.abilityId)];
  }
  return [];
};
/* ------------------------------------------------------------------------- *
 * Fan cards from pages 11–20.
 *
 * The base game does not model packages, wishes, hidden numbers, or an
 * end-of-race score step. Where a card needs one of those concepts the
 * handler uses the closest existing primitive (temporary data, player
 * counters, points, board counters) and the approximation is documented in
 * `docs/custom-racers.md`.
 * ------------------------------------------------------------------------- */

function skipMain(
  racerInstanceId: string,
  sourceAbilityId: string,
): AbilityEffect {
  return {
    type: "SKIP_MAIN_MOVE",
    racerInstanceId,
    sourceAbilityId,
  };
}

function setTemp(
  racerInstanceId: string,
  key: string,
  value: unknown,
  sourceAbilityId: string,
): AbilityEffect {
  return {
    type: "SET_TEMPORARY_DATA",
    racerInstanceId,
    key,
    value,
    sourceAbilityId,
  };
}

function award(
  playerId: string,
  points: number,
  sourceAbilityId: string,
): AbilityEffect {
  return { type: "AWARD_POINTS", playerId, points, sourceAbilityId };
}

function adjustCounter(
  playerId: string,
  key: string,
  amount: number,
  sourceAbilityId: string,
): AbilityEffect {
  return {
    type: "ADJUST_PLAYER_COUNTER",
    playerId,
    key,
    amount,
    sourceAbilityId,
  };
}

function racerOf(
  state: { currentRace?: RaceState | null },
  racerInstanceId: string | undefined,
) {
  if (!racerInstanceId) return undefined;
  return state.currentRace?.racers.find(
    (racer) => racer.instanceId === racerInstanceId,
  );
}

function ownerOf(
  state: { currentRace?: RaceState | null },
  racerInstanceId: string,
) {
  return racerOf(state, racerInstanceId)?.ownerId;
}

function counterAt(
  state: { currentRace?: RaceState | null },
  kind: string,
  position: number,
) {
  return counterList(state).find(
    (counter) => counter.kind === kind && counter.position === position,
  );
}

function leaderRacers(
  state: { currentRace?: RaceState | null },
  excludeRacerInstanceId?: string,
) {
  const racers = activeRacers(state).filter(
    (racer) =>
      racer.racerId !== "frankenstein" &&
      racer.instanceId !== excludeRacerInstanceId,
  );
  if (racers.length === 0) return [];
  const lead = Math.max(...racers.map((racer) => racer.position));
  return racers.filter((racer) => racer.position === lead);
}

/**
 * "In the lead" for the whole race, not just among active racers. Finished
 * racers are ahead of everyone still racing, and eliminated racers are ignored.
 */
function isRaceLeader(
  state: { currentRace?: RaceState | null },
  racerInstanceId: string,
) {
  const race = state.currentRace;
  const own = race?.racers.find(
    (racer) => racer.instanceId === racerInstanceId,
  );
  if (!race || !own || own.finished || own.eliminated) return false;
  return race.racers.every(
    (racer) =>
      racer.instanceId === racerInstanceId ||
      racer.eliminated ||
      (!racer.finished && racer.position <= own.position),
  );
}

function lastPlaceRacers(state: { currentRace?: RaceState | null }) {
  const racers = activeRacers(state);
  if (racers.length === 0) return [];
  const back = Math.min(...racers.map((racer) => racer.position));
  return racers.filter((racer) => racer.position === back);
}

function nearestAhead(
  state: { currentRace?: RaceState | null },
  position: number,
  excludeRacerInstanceId?: string,
) {
  const ahead = activeRacers(state).filter(
    (racer) =>
      racer.position > position && racer.instanceId !== excludeRacerInstanceId,
  );
  if (ahead.length === 0) return undefined;
  const next = Math.min(...ahead.map((racer) => racer.position));
  return ahead.find((racer) => racer.position === next);
}

function nearestBehind(
  state: { currentRace?: RaceState | null },
  position: number,
  excludeRacerInstanceId?: string,
) {
  const behind = activeRacers(state).filter(
    (racer) =>
      racer.position < position && racer.instanceId !== excludeRacerInstanceId,
  );
  if (behind.length === 0) return undefined;
  const next = Math.max(...behind.map((racer) => racer.position));
  return behind.find((racer) => racer.position === next);
}

function requestChoice(
  owner: { ownerId: string },
  prompt: string,
  options: string[],
  parameterName: string,
  sourceAbilityId: string,
): AbilityEffect {
  return {
    type: "REQUEST_DECISION",
    playerId: owner.ownerId,
    prompt,
    options,
    sourceAbilityId,
    parameterName,
    valueType: "string",
  };
}

/** A warp that does not emit stop/share/marked events. */
function quietWarp(
  racerInstanceId: string,
  toPosition: number,
  sourceAbilityId: string,
): AbilityEffect {
  return {
    type: "WARP_RACER",
    racerInstanceId,
    toPosition,
    sourceAbilityId,
    triggersOnStop: false,
  };
}

function placeCounter(
  owner: { instanceId: string },
  kind: string,
  position: number,
  sourceAbilityId: string,
  data?: Record<string, unknown>,
): AbilityEffect {
  return {
    type: "PLACE_COUNTER",
    kind,
    position,
    ownerRacerId: owner.instanceId,
    sourceAbilityId,
    ...(data === undefined ? {} : { data }),
  };
}

function spreadPositions(
  finishPosition: number,
  count: number,
  minimumGap: number,
): number[] {
  const usable = Math.max(count * minimumGap, finishPosition - 1);
  const gap = usable / (count + 1);
  const positions: number[] = [];
  for (let index = 1; index <= count; index += 1) {
    positions.push(
      Math.max(1, Math.min(finishPosition - 1, Math.round(gap * index))),
    );
  }
  return positions;
}

export const deliveryWomanMarked: AbilityHandler = ({ owner, trigger }) => {
  const remaining = asNumber(owner.temporaryData.packages) ?? 4;
  const left = remaining - 1;
  const effects: AbilityEffect[] = [
    setTemp(owner.instanceId, "packages", left, trigger.abilityId),
  ];
  if (left <= 0 && owner.temporaryData.packagesAwarded !== true) {
    effects.push(
      setTemp(owner.instanceId, "packagesAwarded", true, trigger.abilityId),
      award(owner.ownerId, 4, trigger.abilityId),
    );
  }
  return effects;
};

export const demonChoose: AbilityHandler = ({ owner, trigger, state }) => {
  const options = state.players
    .map((player) => player.id)
    .filter((playerId) => playerId !== owner.ownerId);
  const chosen = asString(trigger.parameters.targetPlayerId);
  if (chosen !== undefined && options.includes(chosen)) {
    return [
      setTemp(
        owner.instanceId,
        "demonTargetPlayerId",
        chosen,
        trigger.abilityId,
      ),
    ];
  }
  if (options.length === 0) return [];
  return [
    requestChoice(
      owner,
      "Choose a player whose next turn is weakened by 1.",
      options,
      "targetPlayerId",
      trigger.abilityId,
    ),
  ];
};

export const demonApply: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const target = asString(owner.temporaryData.demonTargetPlayerId);
  if (!target) return [];
  const mover = racerOf(state, asString(event.data.racerId));
  if (!mover || mover.instanceId === owner.instanceId) return [];
  if (mover.ownerId !== target) return [];
  return [
    setTemp(owner.instanceId, "demonTargetPlayerId", null, trigger.abilityId),
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: mover.instanceId,
      amount: -1,
      sourceAbilityId: trigger.abilityId,
      duration: "TURN",
    },
  ];
};

export const detectivePlace: AbilityHandler = ({ owner, trigger, track }) => {
  const positions = spreadPositions(track.finishPosition, 3, 5);
  return positions.map((position) =>
    placeCounter(owner, "clue", position, trigger.abilityId),
  );
};

export const detectiveMove: AbilityHandler = ({ owner, trigger }) =>
  advanceInstead(owner.instanceId, 2, trigger.abilityId);

export const detectiveClue: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track,
}) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  const position = asNumber(event.data.position) ?? owner.position;
  const clues = counterList(state).filter((counter) => counter.kind === "clue");
  const here = clues.find((counter) => counter.position === position);
  if (!here) return [];
  const effects: AbilityEffect[] = [
    {
      type: "REMOVE_COUNTER",
      counterId: here.id,
      sourceAbilityId: trigger.abilityId,
    },
  ];
  if (clues.length === 1) {
    effects.push(
      warp(owner.instanceId, track.finishPosition, trigger.abilityId),
    );
  }
  return effects;
};

export const devilChoose: AbilityHandler = ({ owner, trigger, state }) => {
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.instanceId);
  const chosen = asString(trigger.parameters.targetRacerId);
  if (chosen !== undefined && options.includes(chosen)) {
    return [
      setTemp(owner.instanceId, "devilTarget", chosen, trigger.abilityId),
    ];
  }
  if (options.length === 0) return [];
  return [
    requestChoice(
      owner,
      "Choose a racer to subtract 2 from their next die roll.",
      options,
      "targetRacerId",
      trigger.abilityId,
    ),
  ];
};

export const devilApply: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const target = asString(owner.temporaryData.devilTarget);
  if (!target) return [];
  const mover = racerOf(state, asString(event.data.racerId));
  if (
    !mover ||
    mover.instanceId === owner.instanceId ||
    mover.instanceId !== target
  ) {
    return [];
  }
  return [
    setTemp(owner.instanceId, "devilTarget", null, trigger.abilityId),
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: mover.instanceId,
      amount: -2,
      sourceAbilityId: trigger.abilityId,
      duration: "TURN",
    },
  ];
};

function placeWishes(
  owner: { ownerId: string },
  state: { players: Array<{ id: string }> },
  triggerAbilityId: string,
  key: string,
): AbilityEffect[] {
  return state.players.map((player) =>
    adjustCounter(player.id, key, 1, triggerAbilityId),
  );
}

export const djinnPlace: AbilityHandler = ({ owner, trigger, state }) =>
  placeWishes(owner, state, trigger.abilityId, "wish");

export const djinnSpend: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const mover = racerOf(state, asString(event.data.racerId));
  if (!mover) return [];
  if (playerCounter(state, mover.ownerId, "wish") <= 0) return [];
  return [
    adjustCounter(mover.ownerId, "wish", -1, trigger.abilityId),
    move(mover.instanceId, 4, trigger.abilityId),
    move(owner.instanceId, 2, trigger.abilityId),
  ];
};

export const djinnFinish: AbilityHandler = ({ owner, trigger, state }) => {
  const remaining = playerCounter(state, owner.ownerId, "wish");
  if (remaining <= 0) return [];
  return [
    award(owner.ownerId, remaining, trigger.abilityId),
    adjustCounter(owner.ownerId, "wish", -remaining, trigger.abilityId),
  ];
};

export const doctorProtect: AbilityHandler = () => [];

export const doctorShare: AbilityHandler = ({ owner, trigger }) => [
  move(owner.instanceId, 2, trigger.abilityId),
];

export const doomsayerChoose: AbilityHandler = ({ owner, trigger, state }) => {
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .flatMap((racer) =>
      [1, 2, 3, 4, 5, 6].map((number) => `${racer.instanceId}|${number}`),
    );
  const chosen = asString(trigger.parameters.doomChoice);
  if (chosen !== undefined && options.includes(chosen)) {
    const [racerId, numberText] = chosen.split("|");
    return [
      setTemp(owner.instanceId, "doomsayerTarget", racerId, trigger.abilityId),
      setTemp(
        owner.instanceId,
        "doomsayerNumber",
        Number(numberText),
        trigger.abilityId,
      ),
    ];
  }
  if (options.length === 0) return [];
  return [
    requestChoice(
      owner,
      "Choose a racer and a number they must avoid next turn.",
      options,
      "doomChoice",
      trigger.abilityId,
    ),
  ];
};

export const doomsayerCheck: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const target = asString(owner.temporaryData.doomsayerTarget);
  const number = asNumber(owner.temporaryData.doomsayerNumber);
  if (!target || number === undefined) return [];
  if (asString(event.data.rollerRacerId) !== target) return [];
  // The prophecy applies to the target's next roll only.
  const effects: AbilityEffect[] = [
    setTemp(owner.instanceId, "doomsayerTarget", null, trigger.abilityId),
    setTemp(owner.instanceId, "doomsayerNumber", null, trigger.abilityId),
  ];
  if (asNumber(event.data.roll) !== number) return effects;
  if (!racerOf(state, target)) return effects;
  return [
    ...effects,
    eliminate(target, trigger.abilityId),
    move(owner.instanceId, 5, trigger.abilityId),
  ];
};

export const dopplegangerCopy: AbilityHandler = ({
  owner,
  trigger,
  state,
  abilitiesForRacer,
}) => {
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.instanceId);
  const chosen = asString(trigger.parameters.targetRacerId);
  if (chosen === undefined || !options.includes(chosen)) {
    if (options.length === 0) return [];
    return [
      requestChoice(
        owner,
        "Choose a racer whose ability Doppleganger copies this turn.",
        options,
        "targetRacerId",
        trigger.abilityId,
      ),
    ];
  }
  const target = racerOf(state, chosen);
  if (!target) return [];
  const abilityIds = abilitiesForRacer?.(target.racerId) ?? [];
  return [
    {
      type: "SET_ACTIVE_ABILITIES",
      racerInstanceId: owner.instanceId,
      abilityIds,
      sourceAbilityId: trigger.abilityId,
    },
    setTemp(
      owner.instanceId,
      "copyAbilitiesUntilTurnStart",
      true,
      trigger.abilityId,
    ),
  ];
};

export const dragonPushLeader: AbilityHandler = ({ owner, trigger, state }) => {
  const leaders = leaderRacers(state);
  return leaders.map((racer) =>
    move(racer.instanceId, -3, trigger.abilityId, "PUSH"),
  );
};

export const drJeckyllAdvance: AbilityHandler = ({ owner, trigger }) => {
  if (owner.position < 15) return [];
  return advanceInstead(owner.instanceId, 4, trigger.abilityId);
};

export const druidAdvance: AbilityHandler = ({ owner, trigger, event }) => {
  const source = asString(event.data.ownerRacerId);
  if (!source || source === owner.instanceId) return [];
  if (event.data.optional === false) return [];
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const duchessStart: AbilityHandler = ({ owner, trigger }) => [
  setTemp(owner.instanceId, "duchessPoints", 6, trigger.abilityId),
];

export const duchessMarked: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const points = asNumber(owner.temporaryData.duchessPoints) ?? 0;
  if (points <= 0) return [];
  const stopped = racerOf(state, asString(event.data.racerId));
  if (!stopped) return [];
  return [
    setTemp(owner.instanceId, "duchessPoints", points - 1, trigger.abilityId),
    award(stopped.ownerId, 1, trigger.abilityId),
  ];
};

export const duchessFinish: AbilityHandler = ({ owner, trigger }) => {
  const points = asNumber(owner.temporaryData.duchessPoints) ?? 0;
  if (points <= 0) return [];
  return [
    award(owner.ownerId, points, trigger.abilityId),
    setTemp(owner.instanceId, "duchessPoints", 0, trigger.abilityId),
  ];
};

function rollWatcher(
  wanted: number,
  sourceAbilityId: string,
  ownerRacer: { instanceId: string },
): AbilityEffect[] {
  return [move(ownerRacer.instanceId, 1, sourceAbilityId)];
}

export const dudeAdvance: AbilityHandler = ({ owner, trigger, event }) => {
  if (asNumber(event.data.roll) !== 5) return [];
  return rollWatcher(5, trigger.abilityId, owner);
};

export const dudetteAdvance: AbilityHandler = ({ owner, trigger, event }) => {
  if (asNumber(event.data.roll) !== 1) return [];
  return rollWatcher(1, trigger.abilityId, owner);
};

export const dukePlace: AbilityHandler = ({ owner, trigger, track }) => {
  const positions = spreadPositions(track.finishPosition, 6, 2);
  return [...new Set(positions)].map((position) =>
    placeCounter(owner, "point", position, trigger.abilityId),
  );
};

export const dukeCollect: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const stopped = racerOf(state, asString(event.data.racerId));
  if (!stopped) return [];
  const position = asNumber(event.data.position) ?? stopped.position;
  const points = counterList(state).filter(
    (counter) => counter.kind === "point" && counter.position === position,
  );
  const effects: AbilityEffect[] = [];
  for (const point of points) {
    effects.push({
      type: "REMOVE_COUNTER",
      counterId: point.id,
      sourceAbilityId: trigger.abilityId,
    });
    if (stopped.instanceId === owner.instanceId) {
      effects.push(award(owner.ownerId, 1, trigger.abilityId));
    }
  }
  return effects;
};

export const eagleMove: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(20);
  const debt = owner.temporaryData.eagleDebt === true;
  if (debt) {
    return [
      setTemp(owner.instanceId, "eagleDebt", false, trigger.abilityId),
      move(owner.instanceId, -roll, trigger.abilityId, "PUSH"),
      skipMain(owner.instanceId, trigger.abilityId),
    ];
  }
  return [
    setTemp(owner.instanceId, "eagleDebt", true, trigger.abilityId),
    move(owner.instanceId, roll, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const earthElementalPlace: AbilityHandler = ({
  owner,
  trigger,
  track,
}) => {
  const positions = spreadPositions(track.finishPosition, 2, 6);
  return positions.map((position) =>
    placeCounter(owner, "earth", position, trigger.abilityId),
  );
};

export const earthElementalFinish: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track,
}) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  const position = asNumber(event.data.position) ?? owner.position;
  if (!counterAt(state, "earth", position)) return [];
  return [warp(owner.instanceId, track.finishPosition, trigger.abilityId)];
};

export const easterBunnyPlace: AbilityHandler = ({ owner, trigger, track }) => [
  placeCounter(
    owner,
    "egg",
    Math.max(1, Math.round(track.finishPosition / 2)),
    trigger.abilityId,
  ),
];

export const easterBunnyFind: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const stopped = racerOf(state, asString(event.data.racerId));
  if (!stopped) return [];
  const position = asNumber(event.data.position) ?? stopped.position;
  if (!counterAt(state, "egg", position)) return [];
  if (stopped.instanceId === owner.instanceId) {
    return [award(owner.ownerId, random.rollDie(6), trigger.abilityId)];
  }
  return [award(stopped.ownerId, 1, trigger.abilityId)];
};

export const echoCopy: AbilityHandler = ({ owner, trigger, event, state }) => {
  const movedId = asString(event.data.racerId);
  if (!movedId || movedId === owner.instanceId) return [];
  const mover = racerOf(state, movedId);
  const order = state.currentRace?.turnOrder ?? [];
  const ownerIndex = order.indexOf(owner.ownerId);
  if (!mover || ownerIndex < 0) return [];
  const right = order[(ownerIndex - 1 + order.length) % order.length];
  if (mover.ownerId !== right) return [];
  const from = asNumber(event.data.fromPosition);
  const to = asNumber(event.data.toPosition);
  if (from === undefined || to === undefined || from === to) return [];
  const delta = to - from;
  return [
    move(
      owner.instanceId,
      delta,
      trigger.abilityId,
      delta < 0 ? "PUSH" : "POWER_MOVE",
    ),
  ];
};

export const elfMove: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(12);
  if (roll % 2 !== 0) return [skipMain(owner.instanceId, trigger.abilityId)];
  return [
    move(owner.instanceId, roll, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const elpisAdvance: AbilityHandler = ({ owner, trigger, state }) => {
  if (
    !lastPlaceRacers(state).some(
      (racer) => racer.instanceId === owner.instanceId,
    )
  ) {
    return [];
  }
  return [move(owner.instanceId, 2, trigger.abilityId)];
};

export const emperorBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = random.rollDie(10);
  const defender = random.rollDie(6);
  if (attacker === defender) return [];
  if (attacker > defender) {
    return [move(owner.instanceId, attacker - defender, trigger.abilityId)];
  }
  return [move(other.instanceId, 2, trigger.abilityId)];
};

export const ettinMove: AbilityHandler = ({ owner, trigger, random }) => {
  const big = owner.temporaryData.ettinBig !== false;
  const roll = big ? random.rollDie(10) - 1 : random.rollDie(6) + 1;
  return [
    setTemp(owner.instanceId, "ettinBig", !big, trigger.abilityId),
    move(owner.instanceId, roll, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const executionerShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const victims = sharers(state, owner.instanceId, event);
  const effects: AbilityEffect[] = [];
  for (const victim of victims) {
    effects.push(
      setTemp(victim.instanceId, "abilitiesDisabled", true, trigger.abilityId),
      move(victim.instanceId, -1, trigger.abilityId, "PUSH"),
    );
  }
  if (victims.length > 0) {
    effects.push(
      setTemp(
        owner.instanceId,
        "executionerVictims",
        victims.map((victim) => victim.instanceId),
        trigger.abilityId,
      ),
    );
  }
  return effects;
};

export const executionerReset: AbilityHandler = ({ owner, trigger }) => {
  const victims = asStringArray(owner.temporaryData.executionerVictims);
  if (victims.length === 0) return [];
  return [
    ...victims.map((victim) =>
      setTemp(victim, "abilitiesDisabled", false, trigger.abilityId),
    ),
    setTemp(owner.instanceId, "executionerVictims", [], trigger.abilityId),
  ];
};

export const fairyAdvance: AbilityHandler = ({ owner, trigger }) => [
  move(owner.instanceId, 3, trigger.abilityId),
];

export const familiarPassive: AbilityHandler = () => [];

export const famineStart: AbilityHandler = ({ owner, trigger, state }) =>
  state.players
    .filter((player) => player.id !== owner.ownerId)
    .map((player) => ({
      type: "REMOVE_POINTS" as const,
      playerId: player.id,
      points: 2,
      sourceAbilityId: trigger.abilityId,
    }));

export const bedBugShare: AbilityHandler = ({ owner, trigger, track }) => [
  placeCounter(
    owner,
    "bed_bug",
    Math.min(track.finishPosition - 1, owner.position + 2),
    trigger.abilityId,
  ),
  move(owner.instanceId, 2, trigger.abilityId),
];

export const bedBugTrigger: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const stopped = racerOf(state, asString(event.data.racerId));
  if (!stopped || stopped.instanceId === owner.instanceId) return [];
  const position = asNumber(event.data.position) ?? stopped.position;
  if (!counterAt(state, "bed_bug", position)) return [];
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const beeShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const roll = random.rollDie(6);
  if (roll % 2 === 0) {
    return [
      eliminate(other.instanceId, trigger.abilityId),
      eliminate(owner.instanceId, trigger.abilityId),
      award(owner.ownerId, 5, trigger.abilityId),
    ];
  }
  return [move(owner.instanceId, roll, trigger.abilityId)];
};

function cropPlace(
  owner: { instanceId: string },
  track: { finishPosition: number },
  minimumGap: number,
  sourceAbilityId: string,
): AbilityEffect[] {
  return spreadPositions(track.finishPosition, 2, minimumGap).map((position) =>
    placeCounter(owner, "crop", position, sourceAbilityId),
  );
}

export const farmerPlace: AbilityHandler = ({ owner, trigger, track }) =>
  cropPlace(owner, track, 8, trigger.abilityId);

export const farmGirlPlace: AbilityHandler = ({ owner, trigger, track }) =>
  cropPlace(owner, track, 5, trigger.abilityId);

function cropFind(
  owner: { instanceId: string; position: number },
  state: { currentRace?: RaceState | null },
  event: { data: Record<string, unknown> },
  sourceAbilityId: string,
  ownAdvance: number,
): AbilityEffect[] {
  const stopped = racerOf(state, asString(event.data.racerId));
  if (!stopped) return [];
  const position = asNumber(event.data.position) ?? stopped.position;
  if (!counterAt(state, "crop", position)) return [];
  if (stopped.instanceId === owner.instanceId) {
    return [move(owner.instanceId, ownAdvance, sourceAbilityId)];
  }
  return [move(stopped.instanceId, 1, sourceAbilityId)];
}

export const farmerFind: AbilityHandler = ({ owner, trigger, event, state }) =>
  cropFind(owner, state, event, trigger.abilityId, 7);

export const farmGirlFind: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => cropFind(owner, state, event, trigger.abilityId, 4);

export const fatherTimeCount: AbilityHandler = ({ owner, trigger, track }) => {
  const tokens = asNumber(owner.temporaryData.fatherTimeTokens) ?? 7;
  const left = tokens - 1;
  if (left <= 0) {
    return [
      setTemp(owner.instanceId, "fatherTimeTokens", 0, trigger.abilityId),
      warp(owner.instanceId, track.finishPosition, trigger.abilityId),
    ];
  }
  return [
    setTemp(owner.instanceId, "fatherTimeTokens", left, trigger.abilityId),
  ];
};

export const faunPush: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (asString(event.data.passedRacerId) !== owner.instanceId) return [];
  const moverId = asString(event.data.racerId);
  const mover = racerOf(state, moverId);
  if (!mover || mover.instanceId === owner.instanceId) return [];
  const amount = mover.position - 1 === owner.position ? -4 : -1;
  return [move(mover.instanceId, amount, trigger.abilityId, "PUSH")];
};

export const fireElementalPlace: AbilityHandler = ({
  owner,
  trigger,
  track,
}) => {
  const positions = spreadPositions(track.finishPosition, 5, 2);
  return [...new Set(positions)].map((position) =>
    placeCounter(owner, "fire", position, trigger.abilityId),
  );
};

export const fireElementalTrap: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const stopped = racerOf(state, asString(event.data.racerId));
  if (!stopped || stopped.instanceId === owner.instanceId) return [];
  const position = asNumber(event.data.position) ?? stopped.position;
  if (!counterAt(state, "fire", position)) return [];
  return [
    eliminate(stopped.instanceId, trigger.abilityId),
    move(owner.instanceId, 2, trigger.abilityId),
  ];
};

export const fleaMove: AbilityHandler = ({ owner, trigger, random }) => [
  move(owner.instanceId, Math.max(0, random.rollDie(4) - 1), trigger.abilityId),
  skipMain(owner.instanceId, trigger.abilityId),
];

export const fleaMarked: AbilityHandler = ({ owner, trigger }) => [
  move(owner.instanceId, 14, trigger.abilityId),
];

export const flyMove: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(10);
  if (roll % 2 === 0) return [skipMain(owner.instanceId, trigger.abilityId)];
  return [
    move(owner.instanceId, roll, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const frankensteinStart: AbilityHandler = ({
  owner,
  trigger,
  track,
}) => [
  quietWarp(
    owner.instanceId,
    Math.max(0, track.finishPosition - 1),
    trigger.abilityId,
  ),
];

export const frankensteinMove: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  if (owner.temporaryData.frankensteinDone === true) return [];
  const others = activeRacers(state).filter(
    (racer) => racer.instanceId !== owner.instanceId,
  );
  // With no other racer left to pass or be passed, the printed power can never
  // be lost. Treat it as spent so Frankenstein can race to the finish instead
  // of bouncing off the start line forever.
  if (others.length === 0) {
    return [
      setTemp(owner.instanceId, "frankensteinDone", true, trigger.abilityId),
    ];
  }
  const roll = random.rollDie(6);
  return [
    move(owner.instanceId, -roll, trigger.abilityId, "PUSH"),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const frankensteinPassed: AbilityHandler = ({
  owner,
  trigger,
  event,
  random,
}) => {
  if (owner.temporaryData.frankensteinDone === true) return [];
  const mover = asString(event.data.racerId);
  const passed = asString(event.data.passedRacerId);
  if (mover !== owner.instanceId && passed !== owner.instanceId) return [];
  return [
    setTemp(owner.instanceId, "frankensteinDone", true, trigger.abilityId),
    move(owner.instanceId, random.rollDie(6), trigger.abilityId),
  ];
};

export const franklinStart: AbilityHandler = ({ owner, trigger }) => [
  placeCounter(owner, "kite", 2, trigger.abilityId),
];

export const franklinMove: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
}) => {
  const kite = counterList(state).find((counter) => counter.kind === "kite");
  if (!kite) return [];
  const next = kite.position + 2;
  if (next >= track.finishPosition) {
    return [
      {
        type: "REMOVE_COUNTER",
        counterId: kite.id,
        sourceAbilityId: trigger.abilityId,
      },
      warp(owner.instanceId, track.finishPosition, trigger.abilityId),
    ];
  }
  const effects: AbilityEffect[] = [
    {
      type: "MOVE_COUNTER",
      counterId: kite.id,
      amount: 2,
      sourceAbilityId: trigger.abilityId,
    },
  ];
  // The kite moves first; Franklin only pulls it back if he is standing on
  // the space it just reached.
  if (owner.position === next) {
    effects.push({
      type: "MOVE_COUNTER",
      counterId: kite.id,
      amount: -4,
      sourceAbilityId: trigger.abilityId,
    });
  }
  return effects;
};

export const frogMove: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(12);
  return [
    move(owner.instanceId, roll % 2 === 0 ? roll : 1, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const frostGiantModifier: AbilityHandler = ({
  owner,
  trigger,
  state,
}) => {
  const target = racerOf(state, asString(trigger.parameters.targetRacerId));
  if (!target || target.instanceId === owner.instanceId) return [];
  if (target.position >= owner.position) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: target.instanceId,
      amount: -1,
      sourceAbilityId: trigger.abilityId,
      duration: "RACE",
    },
  ];
};

export const gaiaWarp: AbilityHandler = ({ owner, trigger, state, track }) => {
  const racers = activeRacers(state);
  if (racers.length === 0) return [];
  // Gaia counts as the leader when she is ahead or tied for the lead, so the
  // destination is always one space beyond the highest position on the board.
  const lead = Math.max(...racers.map((racer) => racer.position));
  const target = Math.min(track.finishPosition, lead + 1);
  return [
    warp(owner.instanceId, target, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const gangsterMove: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = Math.min(random.rollDie(6), random.rollDie(8));
  return [
    move(owner.instanceId, roll, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const gargoyleLead: AbilityHandler = ({ owner, trigger, state }) => {
  if (!isRaceLeader(state, owner.instanceId)) return [];
  return [skipMain(owner.instanceId, trigger.abilityId)];
};

export const gargoyleMove: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  if (isRaceLeader(state, owner.instanceId)) return [];
  return [
    move(owner.instanceId, random.rollDie(6) * 2, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const geekMove: AbilityHandler = ({ owner, trigger, random, track }) => {
  const roll = random.rollDie(20);
  if (roll === 20) {
    return [
      setTemp(owner.instanceId, "geekDoublePoints", true, trigger.abilityId),
      warp(owner.instanceId, track.finishPosition, trigger.abilityId),
      skipMain(owner.instanceId, trigger.abilityId),
    ];
  }
  return [
    move(owner.instanceId, 3, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const geekPoints: AbilityHandler = ({ owner, trigger, state }) => {
  if (owner.temporaryData.geekDoublePoints !== true) return [];
  const placement = state.currentRace?.placements.find(
    (entry) => entry.racerInstanceId === owner.instanceId,
  );
  if (!placement) return [];
  return [
    setTemp(owner.instanceId, "geekDoublePoints", false, trigger.abilityId),
    award(owner.ownerId, placement.pointsAwarded, trigger.abilityId),
  ];
};

export const geishaBlock: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  if (asString(event.data.passedRacerId) !== owner.instanceId) return [];
  const mover = racerOf(state, asString(event.data.racerId));
  if (!mover || mover.instanceId === owner.instanceId) return [];
  if (!isMale(mover.racerId)) return [];
  const roll = state.currentRace?.lastRoll;
  if (roll === 5 || roll === 6) return [];
  return [
    quietWarp(
      mover.instanceId,
      Math.max(0, owner.position - 1),
      trigger.abilityId,
    ),
  ];
};

export const generalStart: AbilityHandler = ({ owner, trigger, state }) => {
  const effects: AbilityEffect[] = [];
  for (const racer of activeRacers(state)) {
    if (racer.ownerId !== owner.ownerId) continue;
    if (racer.position !== 0) continue;
    effects.push(quietWarp(racer.instanceId, 3, trigger.abilityId));
  }
  return effects;
};

export const genghisKhanMove: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = Math.min(
    random.rollDie(12),
    random.rollDie(12),
    random.rollDie(12),
  );
  return [
    move(owner.instanceId, roll, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const geniePlace: AbilityHandler = ({ owner, trigger, state }) =>
  placeWishes(owner, state, trigger.abilityId, "wish");

export const genieSpend: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const mover = racerOf(state, asString(event.data.racerId));
  if (!mover) return [];
  if (playerCounter(state, mover.ownerId, "wish") <= 0) return [];
  return [
    adjustCounter(mover.ownerId, "wish", -1, trigger.abilityId),
    move(mover.instanceId, 6, trigger.abilityId),
    move(owner.instanceId, 4, trigger.abilityId),
  ];
};

export const genieFinish: AbilityHandler = ({ owner, trigger, state }) => {
  const remaining = playerCounter(state, owner.ownerId, "wish");
  if (remaining <= 0) return [];
  return [
    award(owner.ownerId, remaining, trigger.abilityId),
    adjustCounter(owner.ownerId, "wish", -remaining, trigger.abilityId),
  ];
};

export const ghostMove: AbilityHandler = ({ owner, trigger, state, track }) => {
  const ahead = activeRacers(state).find(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      racer.position === owner.position + 1,
  );
  if (!ahead) return [];
  return [
    warp(
      owner.instanceId,
      Math.min(track.finishPosition, ahead.position + 1),
      trigger.abilityId,
    ),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const ghoulAdvance: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  if (asNumber(event.data.roll) !== 1) return [];
  const roller = racerOf(state, asString(event.data.rollerRacerId));
  if (!roller || roller.instanceId === owner.instanceId) return [];
  return [
    move(owner.instanceId, 1, trigger.abilityId),
    skipMain(roller.instanceId, trigger.abilityId),
  ];
};

export const giantMove: AbilityHandler = ({ owner, trigger, state, track }) => {
  const newPosition = Math.min(track.finishPosition, owner.position + 8);
  const others = activeRacers(state).filter(
    (racer) => racer.instanceId !== owner.instanceId,
  );
  const lead = others.reduce(
    (best, racer) => Math.max(best, racer.position),
    -1,
  );
  const effects: AbilityEffect[] = [
    move(owner.instanceId, 8, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
  if (newPosition >= lead) {
    effects.unshift(
      setTemp(owner.instanceId, "giantSkipNext", true, trigger.abilityId),
    );
  }
  return effects;
};

export const giantSkip: AbilityHandler = ({ owner, trigger }) => {
  if (owner.temporaryData.giantSkipNext !== true) return [];
  return [
    setTemp(owner.instanceId, "giantSkipNext", false, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const gilgameshMove: AbilityHandler = ({
  owner,
  trigger,
  random,
  track,
}) => {
  if (owner.temporaryData.gilgameshDebt === true) {
    return [
      setTemp(owner.instanceId, "gilgameshDebt", false, trigger.abilityId),
      move(owner.instanceId, -random.rollDie(6), trigger.abilityId, "PUSH"),
      skipMain(owner.instanceId, trigger.abilityId),
    ];
  }
  if (track.finishPosition - owner.position < 13) return [];
  return [
    setTemp(owner.instanceId, "gilgameshDebt", true, trigger.abilityId),
    move(owner.instanceId, 12, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const gladiatorBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = random.rollDie(6);
  const defender = random.rollDie(6);
  if (attacker > defender)
    return [move(owner.instanceId, 2, trigger.abilityId)];
  if (attacker < defender)
    return [move(other.instanceId, 2, trigger.abilityId)];
  return [];
};

export const gnomeModifier: AbilityHandler = ({ owner, trigger, event }) => {
  const roll = asNumber(event.data.roll);
  if (roll === undefined) return [];
  return [
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount: Math.ceil(roll / 2),
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const gnomeShare: AbilityHandler = ({ owner, trigger }) => [
  move(owner.instanceId, 7, trigger.abilityId),
];

export const goblinBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = Math.ceil(random.rollDie(6) / 2);
  const defender = random.rollDie(6);
  if (attacker > defender)
    return [move(owner.instanceId, 8, trigger.abilityId)];
  if (attacker < defender)
    return [move(other.instanceId, 1, trigger.abilityId)];
  return [];
};

export const golemMove: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  const others = activeRacers(state).filter(
    (racer) => racer.instanceId !== owner.instanceId,
  );
  if (others.length === 0)
    return [skipMain(owner.instanceId, trigger.abilityId)];
  const rolls = others.map((racer) => ({ racer, roll: random.rollDie(6) }));
  const high = Math.max(...rolls.map((entry) => entry.roll));
  const winners = rolls.filter((entry) => entry.roll === high);
  const effects: AbilityEffect[] = [
    move(owner.instanceId, high, trigger.abilityId),
  ];
  for (const entry of rolls) {
    if (winners.includes(entry) && winners.length === 1) continue;
    if (winners.length > 1 && entry.roll === high) continue;
    effects.push(move(entry.racer.instanceId, entry.roll, trigger.abilityId));
  }
  effects.push(skipMain(owner.instanceId, trigger.abilityId));
  return effects;
};

export const gorillaMove: AbilityHandler = ({ owner, trigger, random }) => {
  const first = random.rollDie(6);
  const second = random.rollDie(6);
  if (first === second || (first >= 5 && second >= 5)) {
    return [skipMain(owner.instanceId, trigger.abilityId)];
  }
  return [
    move(owner.instanceId, first + second, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const grandmaPlace: AbilityHandler = ({ owner, trigger, state }) =>
  state.players.map((player) =>
    adjustCounter(player.id, "cookie", 1, trigger.abilityId),
  );

export const grandmaSpend: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const roller = racerOf(state, asString(event.data.rollerRacerId));
  if (!roller || roller.ownerId === owner.ownerId) return [];
  if (playerCounter(state, roller.ownerId, "cookie") <= 0) return [];
  return [
    adjustCounter(roller.ownerId, "cookie", -1, trigger.abilityId),
    move(owner.instanceId, 4, trigger.abilityId),
  ];
};

export const grandpaDebuff: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racer = racerOf(state, asString(event.data.racerId));
  if (!racer || racer.instanceId === owner.instanceId) return [];
  if (racer.position !== owner.position) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: racer.instanceId,
      amount: -5,
      sourceAbilityId: trigger.abilityId,
      duration: "TURN",
    },
  ];
};

export const grasshopperShare: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
}) => {
  const next = nearestAhead(state, owner.position, owner.instanceId);
  if (!next) return [move(owner.instanceId, 1, trigger.abilityId)];
  return [
    warp(
      owner.instanceId,
      Math.min(track.finishPosition, next.position + 1),
      trigger.abilityId,
    ),
  ];
};

export const greekPick: AbilityHandler = ({ owner, trigger, state }) => {
  const options = activeRacers(state).map((racer) => racer.instanceId);
  const chosen = asString(trigger.parameters.targetRacerId);
  if (chosen !== undefined && options.includes(chosen)) {
    return [setTemp(owner.instanceId, "greekPick", chosen, trigger.abilityId)];
  }
  if (options.length === 0) return [];
  return [
    requestChoice(
      owner,
      "Choose the racer you think will lose the race.",
      options,
      "targetRacerId",
      trigger.abilityId,
    ),
  ];
};

export const greekCheck: AbilityHandler = ({ owner, trigger, state }) => {
  const pick = asString(owner.temporaryData.greekPick);
  if (!pick) return [];
  const remaining = activeRacers(state);
  if (remaining.length !== 1 || remaining[0]!.instanceId !== pick) return [];
  return [
    award(owner.ownerId, 3, trigger.abilityId),
    setTemp(owner.instanceId, "greekPick", null, trigger.abilityId),
  ];
};

export const gremlinFinish: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
}) => {
  const race = state.currentRace;
  if (!race || race.placements.length !== 1) return [];
  if (owner.finished || owner.eliminated) return [];
  const ranked = [...activeRacers(state)].sort(
    (left, right) => right.position - left.position,
  );
  const rank = ranked.findIndex(
    (racer) => racer.instanceId === owner.instanceId,
  );
  if (rank < 0 || rank > 1) return [];
  return [warp(owner.instanceId, track.finishPosition, trigger.abilityId)];
};

export const grenadierBomb: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  const roll = random.rollDie(6);
  const centre = owner.position + roll;
  const effects: AbilityEffect[] = [];
  for (const racer of activeRacers(state)) {
    if (racer.instanceId === owner.instanceId) continue;
    if (Math.abs(racer.position - centre) <= 1) {
      effects.push(eliminate(racer.instanceId, trigger.abilityId));
    }
  }
  return effects;
};

export const griffinFinish: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track,
}) => {
  const finishedId = asString(event.data.racerId);
  if (finishedId === owner.instanceId) {
    const females = activeRacers(state).filter(
      (racer) =>
        racer.instanceId !== owner.instanceId && !isMale(racer.racerId),
    );
    if (females.length === 0) return [];
    const closest = females.reduce((best, racer) =>
      racer.position > best.position ? racer : best,
    );
    return [warp(closest.instanceId, track.finishPosition, trigger.abilityId)];
  }
  const finisher = racerOf(state, finishedId);
  if (!finisher || isMale(finisher.racerId)) return [];
  if (owner.finished || owner.eliminated) return [];
  return [warp(owner.instanceId, track.finishPosition, trigger.abilityId)];
};

export const groomShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  if (!isMale(other.racerId)) {
    return [
      warp(
        owner.instanceId,
        Math.min(18, track.finishPosition),
        trigger.abilityId,
      ),
    ];
  }
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const gunslingerBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = random.rollDie(6);
  const defender = random.rollDie(6);
  if (attacker === defender) return [];
  if (attacker > defender) {
    const effects: AbilityEffect[] = [
      eliminate(other.instanceId, trigger.abilityId),
    ];
    const next = nearestAhead(state, owner.position, owner.instanceId);
    if (next) {
      effects.push(warp(owner.instanceId, next.position, trigger.abilityId));
    } else {
      effects.push(move(owner.instanceId, 5, trigger.abilityId));
    }
    return effects;
  }
  return [
    eliminate(owner.instanceId, trigger.abilityId),
    move(other.instanceId, 1, trigger.abilityId),
  ];
};

export const gymnastMove: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
}) => {
  const racers = nearestAhead(state, owner.position, owner.instanceId);
  const counterPositions = counterList(state)
    .map((counter) => counter.position)
    .filter((position) => position > owner.position);
  const nextCounter =
    counterPositions.length === 0 ? undefined : Math.min(...counterPositions);
  const racerPosition = racers?.position;
  const target =
    racerPosition === undefined
      ? nextCounter
      : nextCounter === undefined
        ? racerPosition
        : Math.min(racerPosition, nextCounter);
  if (target === undefined) return [];
  return [
    warp(
      owner.instanceId,
      Math.min(track.finishPosition, target),
      trigger.abilityId,
    ),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const haetaeChoose: AbilityHandler = ({ owner, trigger, state }) => {
  const options = state.players.flatMap((player) =>
    [1, 2, 3, 4, 5, 6].map((number) => `${player.id}|${number}`),
  );
  const chosen = asString(trigger.parameters.haetaeChoice);
  if (chosen !== undefined && options.includes(chosen)) {
    const [playerId, numberText] = chosen.split("|");
    return [
      setTemp(owner.instanceId, "haetaePlayer", playerId, trigger.abilityId),
      setTemp(
        owner.instanceId,
        "haetaeNumber",
        Number(numberText),
        trigger.abilityId,
      ),
    ];
  }
  if (options.length === 0) return [];
  return [
    requestChoice(
      owner,
      "Choose a player and a number they must avoid next turn.",
      options,
      "haetaeChoice",
      trigger.abilityId,
    ),
  ];
};

export const haetaeCheck: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const playerId = asString(owner.temporaryData.haetaePlayer);
  const number = asNumber(owner.temporaryData.haetaeNumber);
  if (!playerId || number === undefined) return [];
  const roller = racerOf(state, asString(event.data.rollerRacerId));
  if (!roller || roller.ownerId !== playerId) return [];
  // The prediction applies to the chosen player's next roll only.
  const effects: AbilityEffect[] = [
    setTemp(owner.instanceId, "haetaePlayer", null, trigger.abilityId),
    setTemp(owner.instanceId, "haetaeNumber", null, trigger.abilityId),
  ];
  if (asNumber(event.data.roll) !== number) return effects;
  return [
    ...effects,
    skipMain(roller.instanceId, trigger.abilityId),
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const harpyPush: AbilityHandler = ({ owner, trigger, event, state }) => {
  const males = sharers(state, owner.instanceId, event).filter((racer) =>
    isMale(racer.racerId),
  );
  const effects: AbilityEffect[] = [];
  for (const male of males) {
    effects.push(move(male.instanceId, -4, trigger.abilityId, "PUSH"));
  }
  if (males.length > 0) {
    effects.push(move(owner.instanceId, males.length * 2, trigger.abilityId));
  }
  return effects;
};

export const headlessMove: AbilityHandler = ({ owner, trigger }) => {
  if (owner.temporaryData.headlessNextTwo === true) {
    return [
      setTemp(owner.instanceId, "headlessNextTwo", false, trigger.abilityId),
      {
        type: "SET_MAIN_MOVE_AMOUNT",
        racerInstanceId: owner.instanceId,
        amount: 2,
        sourceAbilityId: trigger.abilityId,
      },
    ];
  }
  return [
    move(owner.instanceId, 6, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
    setTemp(owner.instanceId, "headlessNextTwo", true, trigger.abilityId),
  ];
};

export const helenPick: AbilityHandler = ({ owner, trigger, state }) => {
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.instanceId);
  const chosen = asString(trigger.parameters.targetRacerId);
  if (chosen !== undefined && options.includes(chosen)) {
    return [
      setTemp(owner.instanceId, "helenChosen", chosen, trigger.abilityId),
    ];
  }
  if (options.length === 0) return [];
  return [
    requestChoice(
      owner,
      "Choose the racer Helen of Troy watches.",
      options,
      "targetRacerId",
      trigger.abilityId,
    ),
  ];
};

export const helenShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const chosen = asString(owner.temporaryData.helenChosen);
  if (!chosen) return [];
  const participants = asStringArray(event.data.racerIds);
  if (
    participants.includes(owner.instanceId) &&
    participants.includes(chosen)
  ) {
    return [move(owner.instanceId, 2, trigger.abilityId)];
  }
  if (!participants.includes(chosen)) return [];
  const otherId = participants.find(
    (racerId) => racerId !== chosen && racerId !== owner.instanceId,
  );
  const other = racerOf(state, otherId);
  const chosenRacer = racerOf(state, chosen);
  if (!other || !chosenRacer) return [];
  if (
    other.eliminated ||
    other.finished ||
    chosenRacer.eliminated ||
    chosenRacer.finished
  ) {
    return [];
  }
  const chosenRoll = random.rollDie(6);
  const otherRoll = random.rollDie(6);
  if (chosenRoll === otherRoll) return [];
  const winner = chosenRoll > otherRoll ? chosenRacer : other;
  return [warp(winner.instanceId, owner.position, trigger.abilityId)];
};

export const herculesSkip: AbilityHandler = ({ owner, trigger }) => {
  const skip = asNumber(owner.temporaryData.herculesSkip) ?? 0;
  if (skip <= 0) return [];
  return [
    setTemp(owner.instanceId, "herculesSkip", skip - 1, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const herculesMove: AbilityHandler = ({ owner, trigger, random }) => {
  const total = random.rollDie(10) + random.rollDie(10) + random.rollDie(10);
  const effects: AbilityEffect[] = [
    move(owner.instanceId, total, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
  if (total > 5) {
    effects.unshift(
      setTemp(owner.instanceId, "herculesSkip", 2, trigger.abilityId),
    );
  }
  return effects;
};

export const hermesMove: AbilityHandler = ({ owner, trigger, state }) => {
  const ranked = [...activeRacers(state)].sort(
    (left, right) => right.position - left.position,
  );
  const rank = ranked.findIndex(
    (racer) => racer.instanceId === owner.instanceId,
  );
  if (rank === 1) return [];
  const next = nearestAhead(state, owner.position, owner.instanceId);
  if (!next) return [];
  return [warp(owner.instanceId, next.position, trigger.abilityId)];
};

export const hippiePlace: AbilityHandler = ({ owner, trigger, track }) => {
  const positions = spreadPositions(track.finishPosition, 5, 2);
  return [...new Set(positions)].map((position) =>
    placeCounter(owner, "flower", position, trigger.abilityId),
  );
};

export const hippieTrigger: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const stopped = racerOf(state, asString(event.data.racerId));
  if (!stopped) return [];
  const position = asNumber(event.data.position) ?? stopped.position;
  if (!counterAt(state, "flower", position)) return [];
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const historianPassive: AbilityHandler = () => [];

export const honeyBadgerImmune: AbilityHandler = () => [];

export const horseMove: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(20);
  if (roll % 2 !== 0) return [skipMain(owner.instanceId, trigger.abilityId)];
  return [
    move(owner.instanceId, roll, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const horseflyMove: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(10);
  if (roll % 2 !== 0) return [skipMain(owner.instanceId, trigger.abilityId)];
  return [
    move(owner.instanceId, roll, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const hydraShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const hydras = counterList(state).filter(
    (counter) => counter.kind === "hydra",
  );
  if (hydras.length >= 4) return [];
  return [
    placeCounter(
      owner,
      "hydra",
      Math.min(track.finishPosition - 1, other.position + 1),
      trigger.abilityId,
    ),
  ];
};

export const impCopy: AbilityHandler = ({
  owner,
  trigger,
  state,
  abilitiesForRacer,
}) => {
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.instanceId);
  const chosen = asString(trigger.parameters.targetRacerId);
  if (chosen === undefined || !options.includes(chosen)) {
    if (options.length === 0) return [];
    return [
      requestChoice(
        owner,
        "Choose a racer whose ability Imp borrows this turn.",
        options,
        "targetRacerId",
        trigger.abilityId,
      ),
    ];
  }
  const target = racerOf(state, chosen);
  if (!target) return [];
  return [
    {
      type: "SET_ACTIVE_ABILITIES",
      racerInstanceId: owner.instanceId,
      abilityIds: abilitiesForRacer?.(target.racerId) ?? [],
      sourceAbilityId: trigger.abilityId,
    },
    setTemp(
      owner.instanceId,
      "copyAbilitiesUntilTurnStart",
      true,
      trigger.abilityId,
    ),
  ];
};

export const invisibleManCount: AbilityHandler = ({
  owner,
  trigger,
  random,
  track,
}) => {
  const roll = random.rollDie(6);
  const total = (asNumber(owner.temporaryData.invisibleTotal) ?? 0) + roll;
  const goal = Math.max(0, track.finishPosition - 4);
  if (total >= goal) {
    return [
      setTemp(owner.instanceId, "invisibleTotal", total, trigger.abilityId),
      warp(owner.instanceId, track.finishPosition, trigger.abilityId),
      skipMain(owner.instanceId, trigger.abilityId),
    ];
  }
  return [
    setTemp(owner.instanceId, "invisibleTotal", total, trigger.abilityId),
    quietWarp(owner.instanceId, Math.min(total, goal), trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const itGuyStart: AbilityHandler = ({ owner, trigger }) => [
  setTemp(owner.instanceId, "itGuyOn", false, trigger.abilityId),
];

export const itGuyToggle: AbilityHandler = ({ owner, trigger }) => [
  setTemp(
    owner.instanceId,
    "itGuyOn",
    owner.temporaryData.itGuyOn !== true,
    trigger.abilityId,
  ),
];

export const itGuyFinish: AbilityHandler = ({ owner, trigger }) => {
  if (owner.temporaryData.itGuyOn !== true) return [];
  return [award(owner.ownerId, 5, trigger.abilityId)];
};

export const jabberwockFinish: AbilityHandler = ({
  owner,
  trigger,
  event,
  track,
}) => {
  const roll = asNumber(event.data.roll);
  if (roll === undefined || (roll >= 1 && roll <= 6)) return [];
  return [warp(owner.instanceId, track.finishPosition, trigger.abilityId)];
};

export const jackFrostModifier: AbilityHandler = ({
  owner,
  trigger,
  state,
}) => {
  const target = racerOf(state, asString(trigger.parameters.targetRacerId));
  if (!target || target.instanceId === owner.instanceId) return [];
  if (target.position <= owner.position) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: target.instanceId,
      amount: -1,
      sourceAbilityId: trigger.abilityId,
      duration: "RACE",
    },
  ];
};

export const jesterMove: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  const first = random.rollDie(6);
  const second = random.rollDie(6);
  const third = random.rollDie(6);
  if (first === second && second === third) {
    return [
      move(owner.instanceId, first + second + third, trigger.abilityId),
      skipMain(owner.instanceId, trigger.abilityId),
    ];
  }
  const ahead = nearestAhead(state, owner.position, owner.instanceId);
  const behind = nearestBehind(state, owner.position, owner.instanceId);
  const effects: AbilityEffect[] = [
    move(owner.instanceId, first, trigger.abilityId),
  ];
  if (ahead) effects.push(move(ahead.instanceId, second, trigger.abilityId));
  if (behind)
    effects.push(move(behind.instanceId, -third, trigger.abilityId, "PUSH"));
  effects.push(skipMain(owner.instanceId, trigger.abilityId));
  return effects;
};

export const jokerMove: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  const first = random.rollDie(6);
  const second = random.rollDie(6);
  const third = random.rollDie(6);
  if (first === second && second === third) {
    return [
      move(
        owner.instanceId,
        -(first + second + third),
        trigger.abilityId,
        "PUSH",
      ),
      skipMain(owner.instanceId, trigger.abilityId),
    ];
  }
  const ahead = nearestAhead(state, owner.position, owner.instanceId);
  const behind = nearestBehind(state, owner.position, owner.instanceId);
  const effects: AbilityEffect[] = [
    move(owner.instanceId, first, trigger.abilityId),
  ];
  if (ahead)
    effects.push(move(ahead.instanceId, -second, trigger.abilityId, "PUSH"));
  if (behind)
    effects.push(move(behind.instanceId, -third, trigger.abilityId, "PUSH"));
  effects.push(skipMain(owner.instanceId, trigger.abilityId));
  return effects;
};

export const juggernautMove: AbilityHandler = ({ owner, trigger }) => [
  move(owner.instanceId, 2, trigger.abilityId),
  skipMain(owner.instanceId, trigger.abilityId),
]; /* ------------------------------------------------------------------------- *
 * Fan cards from pages 21–30.
 *
 * These follow the same conservative approach as the earlier batches: when a
 * printed rule needs a concept the engine does not model (a discard pile,
 * replacement racers, an end-of-race scoring step) the handler uses the nearest
 * existing primitive and the approximation is documented in
 * `docs/custom-racers.md`.
 * ------------------------------------------------------------------------- */

function asNumberArray(value: unknown): number[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is number => typeof entry === "number")
    : [];
}

function numberChoices(values: number[]): string[] {
  return values.map((value) => String(value));
}

export const kappaNoop: AbilityHandler = () => [];

export const kingMove: AbilityHandler = ({ owner, trigger }) =>
  advanceInstead(owner.instanceId, 1, trigger.abilityId);

export const kingRoll: AbilityHandler = ({ owner, trigger, event }) => {
  const roll = asNumber(event.data.roll);
  if (roll !== 1 && roll !== 2) return [];
  return [move(owner.instanceId, 5, trigger.abilityId)];
};

export const kingHenryShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.length === 0) return [];
  const females = others.filter((racer) => !isMale(racer.racerId));
  if (females.length > 0) {
    return [
      ...females.map((racer) => eliminate(racer.instanceId, trigger.abilityId)),
      move(owner.instanceId, 2, trigger.abilityId),
    ];
  }
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const knightBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (racerIds.length < 2) return [];
  const position = asNumber(event.data.position) ?? 0;
  const key = `${position}:${[...racerIds].sort().join(",")}`;
  if (owner.temporaryData.knightBattleKey === key) return [];
  const effects: AbilityEffect[] = [
    setTemp(owner.instanceId, "knightBattleKey", key, trigger.abilityId),
  ];
  if (racerIds.includes(owner.instanceId)) {
    const otherId = racerIds.find((id) => id !== owner.instanceId);
    if (!otherId) return [];
    effects.push(
      move(otherId, -1, trigger.abilityId, "PUSH"),
      move(owner.instanceId, 1, trigger.abilityId),
    );
    return effects;
  }
  const [firstId, secondId] = racerIds;
  if (!firstId || !secondId) return [];
  const first = racerOf(state, firstId);
  const second = racerOf(state, secondId);
  if (!first || !second) return [];
  const firstRoll = random.rollDie(6);
  const secondRoll = random.rollDie(6);
  if (firstRoll >= secondRoll) {
    effects.push(
      move(firstId, 1, trigger.abilityId),
      move(secondId, -1, trigger.abilityId, "PUSH"),
    );
  } else {
    effects.push(
      move(secondId, 1, trigger.abilityId),
      move(firstId, -1, trigger.abilityId, "PUSH"),
    );
  }
  effects.push(move(owner.instanceId, 1, trigger.abilityId));
  return effects;
};

export const koboldMove: AbilityHandler = ({ owner, trigger, random }) => {
  const amount = Math.ceil(random.rollDie(6) / 2);
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};

export const koboldBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = random.rollDie(6);
  const defender = random.rollDie(6);
  if (attacker > defender)
    return [move(owner.instanceId, 10, trigger.abilityId)];
  if (attacker < defender) {
    return [
      move(owner.instanceId, 1, trigger.abilityId),
      move(other.instanceId, 2, trigger.abilityId),
    ];
  }
  return [];
};

export const krakenPull: AbilityHandler = ({ owner, trigger, state }) => {
  const targets = activeRacers(state).filter((racer) => {
    if (racer.instanceId === owner.instanceId) return false;
    const distance = racer.position - owner.position;
    return distance === 5 || distance === 6;
  });
  if (targets.length === 0) return [];
  return [
    ...targets.map((racer) =>
      warp(racer.instanceId, owner.position, trigger.abilityId),
    ),
    move(owner.instanceId, 2, trigger.abilityId),
  ];
};

export const ladyPass: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track,
}) => {
  const moverId = asString(event.data.racerId);
  const passedId = asString(event.data.passedRacerId);
  if (!moverId || !passedId) return [];
  if (passedId === owner.instanceId) {
    const mover = racerOf(state, moverId);
    if (!mover || !isMale(mover.racerId)) return [];
    return [
      warp(
        owner.instanceId,
        nextMarkedSpace(mover.position, track.finishPosition),
        trigger.abilityId,
      ),
    ];
  }
  if (moverId === owner.instanceId) {
    const passed = racerOf(state, passedId);
    if (!passed || !isMale(passed.racerId)) return [];
    const markedBehind = Math.max(0, Math.floor((owner.position - 1) / 5) * 5);
    return [warp(passedId, markedBehind, trigger.abilityId)];
  }
  return [];
};

export const ladybugShare: AbilityHandler = ({ owner, trigger, random }) => [
  move(owner.instanceId, random.rollDie(8), trigger.abilityId),
];

export const lamiaStart: AbilityHandler = ({ owner, trigger, state }) => {
  const opponents = state.players.filter(
    (player) => player.id !== owner.ownerId,
  );
  const stolenFrom = opponents
    .filter((player) => player.score > 0)
    .map((player) => player.id);
  const effects: AbilityEffect[] = [
    setTemp(owner.instanceId, "lamiaStolen", stolenFrom, trigger.abilityId),
  ];
  for (const playerId of stolenFrom) {
    effects.push(
      {
        type: "REMOVE_POINTS",
        playerId,
        points: 1,
        sourceAbilityId: trigger.abilityId,
      },
      award(owner.ownerId, 1, trigger.abilityId),
    );
  }
  return effects;
};

export const lamiaShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.length === 0) return [];
  const stolen = asStringArray(owner.temporaryData.lamiaStolen);
  const remaining = new Set(stolen);
  const effects: AbilityEffect[] = [];
  let changed = false;
  for (const other of others) {
    if (remaining.has(other.ownerId)) {
      remaining.delete(other.ownerId);
      changed = true;
      effects.push(award(other.ownerId, 1, trigger.abilityId), {
        type: "REMOVE_POINTS",
        playerId: owner.ownerId,
        points: 1,
        sourceAbilityId: trigger.abilityId,
      });
    } else {
      effects.push(move(owner.instanceId, 3, trigger.abilityId));
    }
  }
  if (changed) {
    effects.unshift(
      setTemp(
        owner.instanceId,
        "lamiaStolen",
        [...remaining],
        trigger.abilityId,
      ),
    );
  }
  return effects;
};

export const leechChoose: AbilityHandler = ({ owner, trigger, state }) => {
  const options = state.players
    .filter((player) => player.id !== owner.ownerId)
    .map((player) => player.id);
  if (options.length === 0) return [];
  const chosen = asString(trigger.parameters.targetPlayerId);
  if (chosen && options.includes(chosen)) {
    return [
      setTemp(owner.instanceId, "leechPlayer", chosen, trigger.abilityId),
    ];
  }
  return [
    requestChoice(
      owner,
      "Choose the player Leech follows this race.",
      options,
      "targetPlayerId",
      trigger.abilityId,
    ),
  ];
};

export const leechSkip: AbilityHandler = ({ owner, trigger }) => [
  skipMain(owner.instanceId, trigger.abilityId),
];

export const leechFollow: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const playerId = asString(owner.temporaryData.leechPlayer);
  if (!playerId) return [];
  const mover = racerOf(state, asString(event.data.racerId));
  if (!mover || mover.instanceId === owner.instanceId) return [];
  if (mover.ownerId !== playerId) return [];
  const from = asNumber(event.data.fromPosition);
  const to = asNumber(event.data.toPosition);
  if (from === undefined || to === undefined) return [];
  const delta = to - from;
  if (delta === 0) return [];
  return [
    move(
      owner.instanceId,
      delta,
      trigger.abilityId,
      delta < 0 ? "PUSH" : "POWER_MOVE",
    ),
  ];
};

export const leprechaunStart: AbilityHandler = ({ owner, trigger }) => [
  setTemp(owner.instanceId, "potOfGold", owner.instanceId, trigger.abilityId),
  setTemp(owner.instanceId, "potOfGoldAwarded", false, trigger.abilityId),
];

export const leprechaunShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  if (asString(owner.temporaryData.potOfGold) !== owner.instanceId) return [];
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  return [
    setTemp(owner.instanceId, "potOfGold", other.instanceId, trigger.abilityId),
  ];
};

export const leprechaunMarked: AbilityHandler = ({ owner, trigger }) => [
  setTemp(owner.instanceId, "potOfGold", owner.instanceId, trigger.abilityId),
];

export const leprechaunFinish: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  if (!asString(event.data.racerId)) return [];
  if (owner.temporaryData.potOfGoldAwarded === true) return [];
  const holderId = asString(owner.temporaryData.potOfGold);
  const holder = racerOf(state, holderId);
  if (!holder) return [];
  return [
    setTemp(owner.instanceId, "potOfGoldAwarded", true, trigger.abilityId),
    setTemp(owner.instanceId, "potOfGold", null, trigger.abilityId),
    award(holder.ownerId, 3, trigger.abilityId),
  ];
};

export const leviathanGather: AbilityHandler = ({ owner, trigger, state }) => {
  const targets = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      Math.abs(racer.position - owner.position) <= 3,
  );
  return targets.map((racer) =>
    warp(racer.instanceId, owner.position, trigger.abilityId),
  );
};

export const lichMark: AbilityHandler = ({ owner, trigger, event, state }) => {
  const startedId = asString(event.data.racerId);
  if (!startedId || startedId === owner.instanceId) return [];
  const started = racerOf(state, startedId);
  if (!started || started.position !== owner.position) return [];
  return [setTemp(startedId, "lichHalfTurn", true, trigger.abilityId)];
};

export const lichClear: AbilityHandler = ({ owner, trigger, event }) => {
  const endedId = asString(event.data.racerId);
  if (!endedId || endedId === owner.instanceId) return [];
  return [setTemp(endedId, "lichHalfTurn", false, trigger.abilityId)];
};

export const lincolnRoll: AbilityHandler = ({ owner, trigger, random }) => {
  const rolls = [
    random.rollDie(20),
    random.rollDie(20),
    random.rollDie(20),
    random.rollDie(20),
  ];
  return advanceInstead(
    owner.instanceId,
    Math.min(...rolls),
    trigger.abilityId,
  );
};

export const lionPlace: AbilityHandler = ({ owner, trigger, track }) =>
  spreadPositions(track.finishPosition, 4, 2).map((position) =>
    placeCounter(owner, "lion_food", position, trigger.abilityId),
  );

export const lionStop: AbilityHandler = ({ owner, trigger, event, state }) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || position === undefined) return [];
  const counter = counterAt(state, "lion_food", position);
  if (!counter) return [];
  const effects: AbilityEffect[] = [
    {
      type: "REMOVE_COUNTER",
      counterId: counter.id,
      sourceAbilityId: trigger.abilityId,
    },
  ];
  if (racerId === owner.instanceId) {
    effects.unshift(
      adjustCounter(owner.ownerId, "lionFood", 1, trigger.abilityId),
    );
  }
  return effects;
};

export const lokiBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (racerIds.length < 2) return [];
  const [firstId, secondId] = racerIds;
  if (!firstId || !secondId) return [];
  const position = asNumber(event.data.position) ?? 0;
  const key = `${position}:${[firstId, secondId].sort().join(",")}`;
  if (owner.temporaryData.lokiBattleKey === key) return [];
  if (!racerOf(state, firstId) || !racerOf(state, secondId)) return [];
  const firstRoll = random.rollDie(6);
  const secondRoll = random.rollDie(6);
  const firstWins = firstRoll >= secondRoll;
  const winner = firstWins ? firstId : secondId;
  const loser = firstWins ? secondId : firstId;
  return [
    setTemp(owner.instanceId, "lokiBattleKey", key, trigger.abilityId),
    move(winner, 1, trigger.abilityId),
    eliminate(loser, trigger.abilityId),
    move(owner.instanceId, 2, trigger.abilityId),
  ];
};
export const madScientistRoll: AbilityHandler = ({
  owner,
  trigger,
  random,
}) => {
  const roll = random.rollDie(100);
  return advanceInstead(
    owner.instanceId,
    roll <= 25 ? roll : 0,
    trigger.abilityId,
  );
};

export const maggotNoop: AbilityHandler = () => [];

export const mammothRoll: AbilityHandler = ({ owner, trigger, random }) => {
  const total = random.rollDie(6) + random.rollDie(6) + random.rollDie(6);
  return advanceInstead(owner.instanceId, total, trigger.abilityId);
};

export const mammothDoubleFinish: AbilityHandler = ({
  owner,
  trigger,
  event,
  track,
}) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  if (asNumber(event.data.position) !== track.finishPosition - 1) return [];
  if (owner.temporaryData.mammothFirstFinish === true) return [];
  return [
    setTemp(owner.instanceId, "mammothFirstFinish", true, trigger.abilityId),
  ];
};

export const manEatingPlantDevour: AbilityHandler = ({
  owner,
  trigger,
  state,
}) => {
  const targets = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      racer.position === owner.position + 1,
  );
  if (targets.length === 0) return [];
  return [
    ...targets.map((racer) => eliminate(racer.instanceId, trigger.abilityId)),
    move(owner.instanceId, targets.length * 2, trigger.abilityId),
  ];
};

export const maniaPass: AbilityHandler = ({ owner, trigger, event }) => {
  const moverId = asString(event.data.racerId);
  const passedId = asString(event.data.passedRacerId);
  if (!moverId || !passedId) return [];
  if (passedId === owner.instanceId) {
    return [move(moverId, -1, trigger.abilityId, "PUSH")];
  }
  if (moverId === owner.instanceId) {
    return [move(owner.instanceId, 1, trigger.abilityId)];
  }
  return [];
};

export const manticoreBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = random.rollDie(6);
  const defender = random.rollDie(6);
  if (attacker > defender) {
    return [
      award(owner.ownerId, 1, trigger.abilityId),
      move(owner.instanceId, 1, trigger.abilityId),
    ];
  }
  if (attacker < defender) {
    return [
      award(other.ownerId, 1, trigger.abilityId),
      move(other.instanceId, 1, trigger.abilityId),
    ];
  }
  return [];
};

export const skipOccupiedSpaces: AbilityHandler = () => [];

export const martianMarked: AbilityHandler = ({ owner, trigger, state }) => {
  const destination = Math.max(0, owner.position - 1);
  return activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => warp(racer.instanceId, destination, trigger.abilityId));
};

export const mathematicianRoll: AbilityHandler = ({
  owner,
  trigger,
  random,
}) => {
  const amount = Math.max(
    0,
    random.rollDie(20) - random.rollDie(10) + random.rollDie(6),
  );
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};

export const maverickPredict: AbilityHandler = ({ owner, trigger }) => {
  const chosen = asString(trigger.parameters.maverickPredict);
  if (chosen !== undefined) {
    const value = Number(chosen);
    if (Number.isInteger(value) && value >= 1 && value <= 6) {
      return [
        setTemp(owner.instanceId, "maverickPredict", value, trigger.abilityId),
      ];
    }
  }
  return [
    requestChoice(
      owner,
      "Predict your main-move roll.",
      numberChoices([1, 2, 3, 4, 5, 6]),
      "maverickPredict",
      trigger.abilityId,
    ),
  ];
};

export const maverickApply: AbilityHandler = ({ owner, trigger, event }) => {
  if (asString(event.data.rollerRacerId) !== owner.instanceId) return [];
  const roll = asNumber(event.data.roll);
  const prediction = asNumber(owner.temporaryData.maverickPredict);
  if (roll === undefined || prediction === undefined) return [];
  const amount = roll === prediction ? roll * 3 : Math.ceil(roll / 2);
  return [
    setTemp(owner.instanceId, "maverickPredict", null, trigger.abilityId),
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const mechaRoll: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(100);
  return advanceInstead(
    owner.instanceId,
    roll <= 50 ? 1 : 6,
    trigger.abilityId,
  );
};

export const medicProtect: AbilityHandler = () => [];

export const medicShare: AbilityHandler = ({ owner, trigger }) => [
  move(owner.instanceId, 1, trigger.abilityId),
];

export const medusaShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const others = sharers(state, owner.instanceId, event);
  return others.map((racer) =>
    setTemp(racer.instanceId, "skipNextTurn", true, trigger.abilityId),
  );
};

export const merchantSwap: AbilityHandler = ({ owner, trigger, state }) => {
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.instanceId);
  if (options.length === 0) return [];
  const chosen = asString(trigger.parameters.targetRacerId);
  if (chosen && options.includes(chosen)) {
    return [
      {
        type: "SWAP_RACERS",
        firstRacerInstanceId: owner.instanceId,
        secondRacerInstanceId: chosen,
        sourceAbilityId: trigger.abilityId,
      },
      skipMain(owner.instanceId, trigger.abilityId),
    ];
  }
  return [
    requestChoice(
      owner,
      "Choose a racer to swap spaces with.",
      options,
      "targetRacerId",
      trigger.abilityId,
    ),
  ];
};

export const mermaidMove: AbilityHandler = ({ owner, trigger, state }) => {
  const males = activeRacers(state).filter((racer) => isMale(racer.racerId));
  if (males.length === 0) return [];
  return [
    ...males.map((racer) =>
      move(racer.instanceId, -2, trigger.abilityId, "PUSH"),
    ),
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const midasShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const others = sharers(state, owner.instanceId, event);
  return others.map((racer) =>
    adjustCounter(racer.ownerId, "gold", 1, trigger.abilityId),
  );
};

export const midasBonus: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const targetId = asString(event.data.targetRacerId);
  if (!targetId) return [];
  const target = racerOf(state, targetId);
  if (!target) return [];
  let amount = 0;
  if (target.instanceId === owner.instanceId) {
    amount = state.players
      .filter((player) => player.id !== owner.ownerId)
      .reduce((total, player) => total + (player.counters?.gold ?? 0), 0);
  } else if (target.ownerId !== owner.ownerId) {
    amount = playerCounter(state, target.ownerId, "gold");
  }
  if (amount <= 0) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: targetId,
      amount,
      sourceAbilityId: trigger.abilityId,
      duration: "TURN",
    },
  ];
};

export const mindflayerBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
  abilitiesForRacer,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = random.rollDie(6);
  const defender = random.rollDie(6);
  if (attacker > defender) {
    const gained = abilitiesForRacer?.(other.racerId) ?? [];
    return [
      move(owner.instanceId, 1, trigger.abilityId),
      {
        type: "SET_ACTIVE_ABILITIES",
        racerInstanceId: owner.instanceId,
        abilityIds: [...new Set([trigger.abilityId, ...gained])],
        sourceAbilityId: trigger.abilityId,
      },
      eliminate(other.instanceId, trigger.abilityId),
    ];
  }
  if (attacker < defender) {
    return [move(other.instanceId, 1, trigger.abilityId)];
  }
  return [];
};

export const minerPlace: AbilityHandler = ({ owner, trigger, track }) =>
  spreadPositions(track.finishPosition, 5, 2).map((position) =>
    placeCounter(owner, "gold_nugget", position, trigger.abilityId),
  );

export const minerCollect: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || position === undefined) return [];
  const counter = counterAt(state, "gold_nugget", position);
  if (!counter) return [];
  const racer = racerOf(state, racerId);
  if (!racer) return [];
  return [
    {
      type: "REMOVE_COUNTER",
      counterId: counter.id,
      sourceAbilityId: trigger.abilityId,
    },
    award(
      racer.ownerId,
      racer.instanceId === owner.instanceId ? 2 : 1,
      trigger.abilityId,
    ),
  ];
};

export const monkMove: AbilityHandler = ({ owner, trigger }) =>
  advanceInstead(owner.instanceId, 3, trigger.abilityId);

export const monkImmune: AbilityHandler = () => [];

export const monkeySkip: AbilityHandler = ({ owner, trigger, state }) => {
  const others = activeRacers(state).filter(
    (racer) => racer.instanceId !== owner.instanceId,
  );
  // With nobody else left to roll, skipping every turn would deadlock the race.
  if (others.length === 0) return [];
  return [skipMain(owner.instanceId, trigger.abilityId)];
};

export const monkeyRoll: AbilityHandler = ({ owner, trigger, event }) => {
  const roll = asNumber(event.data.roll);
  if (roll === undefined || roll >= 6) return [];
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const monsterShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const others = sharers(state, owner.instanceId, event);
  return others.map((racer) =>
    move(racer.instanceId, -3, trigger.abilityId, "PUSH"),
  );
};

export const montezumaBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = random.rollDie(8);
  const defender = random.rollDie(8);
  if (attacker > defender) {
    return [move(owner.instanceId, attacker - defender, trigger.abilityId)];
  }
  if (attacker < defender) {
    return [move(other.instanceId, 2, trigger.abilityId)];
  }
  return [];
};

export const moraShare: AbilityHandler = ({ owner, trigger, event, state }) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.length === 0) return [];
  const last = lastPlaceRacers(state);
  const lastPosition = last[0]?.position ?? 0;
  if (owner.position === lastPosition) {
    return [
      ...others.map((racer) => move(racer.instanceId, 2, trigger.abilityId)),
      move(owner.instanceId, 6, trigger.abilityId),
    ];
  }
  return others.map((racer) =>
    warp(racer.instanceId, lastPosition, trigger.abilityId),
  );
};

export const morpheusStart: AbilityHandler = ({ owner, trigger }) => {
  if (owner.temporaryData.morpheusReady === true) {
    return [
      move(owner.instanceId, 10, trigger.abilityId),
      setTemp(owner.instanceId, "morpheusReady", false, trigger.abilityId),
      setTemp(owner.instanceId, "morpheusNumbers", null, trigger.abilityId),
      setTemp(owner.instanceId, "morpheusSeen", [], trigger.abilityId),
    ];
  }
  const chosen = asString(trigger.parameters.morpheusNumbers);
  if (chosen) {
    const values = chosen
      .split(",")
      .map((entry) => Number(entry))
      .filter((value) => Number.isInteger(value) && value >= 1 && value <= 6);
    if (new Set(values).size === 2) {
      return [
        setTemp(owner.instanceId, "morpheusNumbers", values, trigger.abilityId),
        setTemp(owner.instanceId, "morpheusSeen", [], trigger.abilityId),
      ];
    }
  }
  const options: string[] = [];
  for (let first = 1; first <= 6; first += 1) {
    for (let second = first + 1; second <= 6; second += 1) {
      options.push(`${first},${second}`);
    }
  }
  return [
    requestChoice(
      owner,
      "Choose two different numbers for Morpheus.",
      options,
      "morpheusNumbers",
      trigger.abilityId,
    ),
  ];
};

export const morpheusTrack: AbilityHandler = ({ owner, trigger, event }) => {
  const numbers = asNumberArray(owner.temporaryData.morpheusNumbers);
  if (numbers.length !== 2) return [];
  const roll = asNumber(event.data.roll);
  if (roll === undefined || !numbers.includes(roll)) return [];
  const seen = new Set([
    ...asNumberArray(owner.temporaryData.morpheusSeen),
    roll,
  ]);
  const ready = numbers.every((number) => seen.has(number));
  return [
    setTemp(owner.instanceId, "morpheusSeen", [...seen], trigger.abilityId),
    ...(ready
      ? [setTemp(owner.instanceId, "morpheusReady", true, trigger.abilityId)]
      : []),
  ];
};

export const motherNatureMove: AbilityHandler = ({ owner, trigger, state }) => {
  const ahead = activeRacers(state).filter(
    (racer) => racer.position > owner.position,
  );
  const males = ahead.filter((racer) => isMale(racer.racerId)).length;
  const females = ahead.filter((racer) => !isMale(racer.racerId)).length;
  const amount = Math.max(males, females * 2);
  if (amount <= 0) return [];
  return [move(owner.instanceId, amount, trigger.abilityId)];
};

export const mothmanMove: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (racerIds.length < 2 || racerIds.includes(owner.instanceId)) return [];
  const position = asNumber(event.data.position);
  if (position === undefined) return [];
  if (!racerOf(state, racerIds[0])) return [];
  return [warp(owner.instanceId, position, trigger.abilityId)];
};

export const mummyStart: AbilityHandler = ({ owner, trigger, state }) => {
  return state.players
    .filter((player) => player.id !== owner.ownerId)
    .map((player) => adjustCounter(player.id, "curse", 1, trigger.abilityId));
};

export const mummyShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const others = sharers(state, owner.instanceId, event);
  return others
    .filter((racer) => playerCounter(state, racer.ownerId, "curse") > 0)
    .map((racer) =>
      adjustCounter(racer.ownerId, "curse", -1, trigger.abilityId),
    );
};

export const mummyFinish: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  if (!asString(event.data.racerId)) return [];
  if (owner.temporaryData.mummyCursesResolved === true) return [];
  const effects: AbilityEffect[] = [
    setTemp(owner.instanceId, "mummyCursesResolved", true, trigger.abilityId),
  ];
  for (const player of state.players) {
    const curses = player.counters?.curse ?? 0;
    if (curses <= 0) continue;
    effects.push(
      {
        type: "REMOVE_POINTS",
        playerId: player.id,
        points: curses,
        sourceAbilityId: trigger.abilityId,
      },
      adjustCounter(player.id, "curse", -curses, trigger.abilityId),
    );
  }
  return effects;
};

export const museChoose: AbilityHandler = ({ owner, trigger, state }) => {
  const options = state.players
    .filter((player) => player.id !== owner.ownerId)
    .map((player) => player.id);
  if (options.length === 0) return [];
  const chosen = asString(trigger.parameters.targetPlayerId);
  if (chosen && options.includes(chosen)) {
    return [setTemp(owner.instanceId, "musePlayer", chosen, trigger.abilityId)];
  }
  return [
    requestChoice(
      owner,
      "Choose a player for Muse to follow.",
      options,
      "targetPlayerId",
      trigger.abilityId,
    ),
  ];
};

export const museCheck: AbilityHandler = ({ owner, trigger, state }) => {
  const playerId = asString(owner.temporaryData.musePlayer);
  if (!playerId) return [];
  const leaders = leaderRacers(state).filter(
    (racer) => racer.ownerId === playerId,
  );
  if (leaders.length === 0) return [];
  return [move(owner.instanceId, 4, trigger.abilityId)];
};

export const napoleonDestroy: AbilityHandler = ({ owner, trigger, event }) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  const passedId = asString(event.data.passedRacerId);
  if (!passedId) return [];
  return [eliminate(passedId, trigger.abilityId)];
};

export const necromancerNoop: AbilityHandler = () => [];

export const necromancer2Move: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.instanceId);
  if (options.length === 0) {
    return [move(owner.instanceId, 1, trigger.abilityId)];
  }
  const chosen = asString(trigger.parameters.targetRacerId);
  if (!chosen || !options.includes(chosen)) {
    return [
      requestChoice(
        owner,
        "Choose a racer to pull back.",
        options,
        "targetRacerId",
        trigger.abilityId,
      ),
    ];
  }
  return [
    move(chosen, -random.rollDie(6), trigger.abilityId, "PUSH"),
    move(owner.instanceId, 1, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const nightmareMove: AbilityHandler = ({ owner, trigger }) => {
  const chosen = asString(trigger.parameters.nightmareAmount);
  if (chosen !== undefined) {
    const value = Number(chosen);
    if (Number.isInteger(value) && value >= 1 && value <= 3) {
      return advanceInstead(owner.instanceId, value, trigger.abilityId);
    }
  }
  return [
    requestChoice(
      owner,
      "Choose how many spaces Nightmare advances.",
      numberChoices([1, 2, 3]),
      "nightmareAmount",
      trigger.abilityId,
    ),
  ];
};

export const nightmareShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (racerIds.length < 3) return [];
  if (!racerIds.includes(owner.instanceId)) return [];
  return [warp(owner.instanceId, track.finishPosition, trigger.abilityId)];
};

export const nikeMove: AbilityHandler = ({ owner, trigger, state, track }) => {
  const leaders = leaderRacers(state).filter(
    (racer) => racer.instanceId !== owner.instanceId,
  );
  const leader = leaders[0] ?? leaderRacers(state)[0];
  if (!leader) return [skipMain(owner.instanceId, trigger.abilityId)];
  const behind = Math.max(0, leader.position - 6);
  return [
    warp(owner.instanceId, leader.position, trigger.abilityId),
    ...activeRacers(state)
      .filter((racer) => racer.instanceId !== owner.instanceId)
      .map((racer) => warp(racer.instanceId, behind, trigger.abilityId)),
    setTemp(owner.instanceId, "skipNextTurn", true, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const ninjaIgnore: AbilityHandler = () => [];

export const ninja2Start: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const startedId = asString(event.data.racerId);
  if (!startedId || startedId === owner.instanceId) return [];
  const started = racerOf(state, startedId);
  if (!started || started.position !== owner.position) return [];
  return [
    setTemp(
      owner.instanceId,
      "ninja2FollowRacerId",
      startedId,
      trigger.abilityId,
    ),
  ];
};

export const ninja2Follow: AbilityHandler = ({ owner, trigger, event }) => {
  const followId = asString(owner.temporaryData.ninja2FollowRacerId);
  if (!followId || asString(event.data.racerId) !== followId) return [];
  const from = asNumber(event.data.fromPosition);
  const to = asNumber(event.data.toPosition);
  if (from === undefined || to === undefined) return [];
  const delta = to - from;
  if (delta === 0) return [];
  return [
    move(
      owner.instanceId,
      delta,
      trigger.abilityId,
      delta < 0 ? "PUSH" : "POWER_MOVE",
    ),
    setTemp(owner.instanceId, "ninja2FollowRacerId", null, trigger.abilityId),
  ];
};

export const nobleStart: AbilityHandler = ({ owner, trigger, state }) => [
  adjustCounter(
    owner.ownerId,
    "noble",
    3 - playerCounter(state, owner.ownerId, "noble"),
    trigger.abilityId,
  ),
];

export const nobleSpend: AbilityHandler = ({ owner, trigger, state }) => {
  if (playerCounter(state, owner.ownerId, "noble") <= 0) return [];
  return [
    adjustCounter(owner.ownerId, "noble", -1, trigger.abilityId),
    ...advanceInstead(owner.instanceId, 6, trigger.abilityId),
  ];
};

export const nobleFinish: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  if (!asString(event.data.racerId)) return [];
  const remaining = playerCounter(state, owner.ownerId, "noble");
  if (remaining <= 0) return [];
  return [
    award(owner.ownerId, remaining, trigger.abilityId),
    adjustCounter(owner.ownerId, "noble", -remaining, trigger.abilityId),
  ];
};

export const nostradamusChoose: AbilityHandler = ({
  owner,
  trigger,
  state,
}) => {
  const options = state.players
    .filter((player) => player.id !== owner.ownerId)
    .map((player) => player.id);
  if (options.length === 0) return [];
  const chosen = asString(trigger.parameters.targetPlayerId);
  if (chosen && options.includes(chosen)) {
    return [
      setTemp(owner.instanceId, "nostradamusPlayer", chosen, trigger.abilityId),
    ];
  }
  return [
    requestChoice(
      owner,
      "Choose the player Nostradamus shadows.",
      options,
      "targetPlayerId",
      trigger.abilityId,
    ),
  ];
};

export const nostradamusCheck: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const chosen = asString(owner.temporaryData.nostradamusPlayer);
  if (!chosen) return [];
  const finished = racerOf(state, asString(event.data.racerId));
  if (!finished || finished.ownerId !== chosen) return [];
  if (finished.finishPosition === undefined) return [];
  const points = state.settings.scoringTable[finished.finishPosition - 1] ?? 0;
  if (points <= 0) return [];
  return [award(owner.ownerId, points, trigger.abilityId)];
};

export const nuckelaveeShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  return sharers(state, owner.instanceId, event).map((racer) =>
    eliminate(racer.instanceId, trigger.abilityId),
  );
};

export const nunShare: AbilityHandler = ({ owner, trigger, event, state }) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.length === 0) return [];
  if (others.some((racer) => isMale(racer.racerId))) {
    return [move(owner.instanceId, 3, trigger.abilityId)];
  }
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const nymphMove: AbilityHandler = ({ owner, trigger, state }) => {
  const males = activeRacers(state).filter(
    (racer) => racer.position > owner.position && isMale(racer.racerId),
  );
  return males.map((racer) =>
    move(racer.instanceId, -4, trigger.abilityId, "PUSH"),
  );
};

export const nyxStart: AbilityHandler = ({ owner, trigger }) => [
  setTemp(owner.instanceId, "nyxPassed", [], trigger.abilityId),
];

export const nyxPass: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track,
}) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  const passedId = asString(event.data.passedRacerId);
  if (!passedId) return [];
  const passed = new Set([
    ...asStringArray(owner.temporaryData.nyxPassed),
    passedId,
  ]);
  const opponents = activeRacers(state).filter(
    (racer) => racer.instanceId !== owner.instanceId,
  );
  const allPassed = opponents.every((racer) => passed.has(racer.instanceId));
  if (!allPassed) {
    return [
      setTemp(owner.instanceId, "nyxPassed", [...passed], trigger.abilityId),
    ];
  }
  return [warp(owner.instanceId, track.finishPosition, trigger.abilityId)];
};

export const odinRoll: AbilityHandler = ({ owner, trigger, random }) => {
  const first = random.rollDie(6);
  const second = random.rollDie(6);
  const total = first + second;
  const amount = first === second || total === 7 ? 0 : total;
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};

export const odysseusPlace: AbilityHandler = ({ owner, trigger }) => [
  placeCounter(owner, "trojan_horse", 0, trigger.abilityId),
];

export const odysseusMove: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
}) => {
  const horse = counterList(state).find(
    (counter) => counter.kind === "trojan_horse",
  );
  if (!horse) return [];
  const next = horse.position + 5;
  const effects: AbilityEffect[] = [
    {
      type: "MOVE_COUNTER",
      counterId: horse.id,
      amount: 5,
      sourceAbilityId: trigger.abilityId,
    },
  ];
  if (next >= track.finishPosition) {
    effects.push(
      setTemp(
        owner.instanceId,
        "odysseusHorseFinished",
        true,
        trigger.abilityId,
      ),
    );
  }
  return effects;
};

export const ogreBattle: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  const target = activeRacers(state).find(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      racer.position === owner.position + 1,
  );
  if (!target) return [];
  const attacker = random.rollDie(6);
  const defender = random.rollDie(6);
  const effects: AbilityEffect[] = [
    skipMain(owner.instanceId, trigger.abilityId),
  ];
  if (attacker > defender) {
    effects.push(move(owner.instanceId, 3, trigger.abilityId));
  } else if (attacker < defender) {
    effects.push(move(target.instanceId, 3, trigger.abilityId));
  }
  return effects;
};

export const oniBattle: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  const target = activeRacers(state).find(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      racer.position === owner.position - 1,
  );
  if (!target) return [];
  const attacker = random.rollDie(6);
  const defender = random.rollDie(6);
  const effects: AbilityEffect[] = [
    skipMain(owner.instanceId, trigger.abilityId),
  ];
  if (attacker > defender) {
    effects.push(move(owner.instanceId, 3, trigger.abilityId));
  } else if (attacker < defender) {
    effects.push(move(target.instanceId, 3, trigger.abilityId));
  }
  return effects;
};

export const oracleGuess: AbilityHandler = ({ owner, trigger, event }) => {
  const rollerId = asString(event.data.racerId);
  if (!rollerId) return [];
  const chosen = asString(trigger.parameters.oracleGuess);
  if (chosen !== undefined) {
    const value = Number(chosen);
    if (Number.isInteger(value) && value >= 1 && value <= 6) {
      return [
        setTemp(owner.instanceId, "oracleGuess", value, trigger.abilityId),
        setTemp(owner.instanceId, "oracleRoller", rollerId, trigger.abilityId),
      ];
    }
  }
  return [
    requestChoice(
      owner,
      "Guess the next die roll.",
      numberChoices([1, 2, 3, 4, 5, 6]),
      "oracleGuess",
      trigger.abilityId,
    ),
  ];
};

export const oracleCheck: AbilityHandler = ({ owner, trigger, event }) => {
  const rollerId = asString(owner.temporaryData.oracleRoller);
  if (!rollerId || asString(event.data.rollerRacerId) !== rollerId) return [];
  const guess = asNumber(owner.temporaryData.oracleGuess);
  const roll = asNumber(event.data.roll);
  if (guess === undefined || roll === undefined) return [];
  const effects: AbilityEffect[] = [
    setTemp(owner.instanceId, "oracleGuess", null, trigger.abilityId),
    setTemp(owner.instanceId, "oracleRoller", null, trigger.abilityId),
  ];
  if (guess !== roll) return effects;
  return [...effects, move(owner.instanceId, 1, trigger.abilityId)];
};

export const orangutanRoll: AbilityHandler = ({ owner, trigger, random }) => {
  const first = random.rollDie(4);
  const second = random.rollDie(4);
  return advanceInstead(
    owner.instanceId,
    first === second ? 0 : first + second,
    trigger.abilityId,
  );
};

export const orcBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
  track,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const attacker = random.rollDie(6);
  const defender = random.rollDie(6);
  if (attacker > defender) {
    return [
      warp(
        owner.instanceId,
        nextMarkedSpace(owner.position, track.finishPosition),
        trigger.abilityId,
      ),
    ];
  }
  if (attacker < defender) {
    return [move(other.instanceId, 1, trigger.abilityId)];
  }
  return [];
};

export const orcusFinish: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  const racer = racerOf(state, owner.instanceId);
  if (!racer || racer.finishPosition === undefined) return [];
  const points = state.settings.scoringTable[racer.finishPosition - 1] ?? 0;
  if (points <= 0) return [];
  return [award(owner.ownerId, points, trigger.abilityId)];
};

export const outlawRoll: AbilityHandler = ({ owner, trigger, random }) => {
  const first = random.rollDie(10);
  const second = random.rollDie(10);
  return advanceInstead(
    owner.instanceId,
    Math.min(first, second),
    trigger.abilityId,
  );
};

export const pandoraPlace: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
  random,
}) => {
  const occupied = new Set<number>([
    ...activeRacers(state).map((racer) => racer.position),
    ...counterList(state).map((counter) => counter.position),
  ]);
  const candidates: number[] = [];
  for (let position = 1; position < track.finishPosition; position += 1) {
    if (!occupied.has(position)) candidates.push(position);
  }
  if (candidates.length === 0) return [];
  const index =
    candidates.length === 1 ? 0 : random.rollDie(candidates.length) - 1;
  const position = candidates[index]!;
  return [placeCounter(owner, "pandora_box", position, trigger.abilityId)];
};

export const pandoraTrap: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || racerId === owner.instanceId || position === undefined) {
    return [];
  }
  const counter = counterAt(state, "pandora_box", position);
  if (!counter) return [];
  return [
    {
      type: "REMOVE_COUNTER",
      counterId: counter.id,
      sourceAbilityId: trigger.abilityId,
    },
    ...activeRacers(state)
      .filter((racer) => racer.instanceId !== owner.instanceId)
      .map((racer) => warp(racer.instanceId, 0, trigger.abilityId)),
  ];
};

export const paratrooperStart: AbilityHandler = ({
  owner,
  trigger,
  track,
  random,
}) => [
  warp(
    owner.instanceId,
    Math.min(random.rollDie(20), Math.max(0, track.finishPosition - 1)),
    trigger.abilityId,
  ),
];

export const pestilenceStart: AbilityHandler = ({ owner, trigger, state }) => {
  return activeRacers(state)
    .filter((racer) => racer.ownerId !== owner.ownerId)
    .map((racer) => eliminate(racer.instanceId, trigger.abilityId));
};

export const phantomMove: AbilityHandler = ({ owner, trigger, state }) => {
  return [
    move(owner.instanceId, 3, trigger.abilityId),
    ...activeRacers(state)
      .filter((racer) => racer.instanceId !== owner.instanceId)
      .map((racer) => move(racer.instanceId, -2, trigger.abilityId, "PUSH")),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const pharaohMarked: AbilityHandler = ({ owner, trigger, track }) => {
  const next = nextMarkedSpace(owner.position, track.finishPosition);
  const target = Math.min(next + 1, track.finishPosition);
  if (target <= owner.position) return [];
  return [warp(owner.instanceId, target, trigger.abilityId)];
};

export const philosopherCancel: AbilityHandler = ({
  owner,
  trigger,
  event,
}) => {
  const abilityOwner = asString(event.data.ownerRacerId);
  if (!abilityOwner || abilityOwner === owner.instanceId) return [];
  if (event.data.optional !== true) return [];
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const pilgrimReroll: AbilityHandler = ({
  owner,
  trigger,
  event,
  random,
}) => {
  if (asString(event.data.rollerRacerId) !== owner.instanceId) return [];
  const roll = asNumber(event.data.roll);
  if (roll !== 1) return [];
  return [
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount: random.rollDie(6),
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const pilotPlace: AbilityHandler = ({ owner, trigger }) => [
  placeCounter(owner, "airplane", 4, trigger.abilityId),
];

export const pilotMove: AbilityHandler = ({ owner, trigger, state, track }) => {
  const plane = counterList(state).find(
    (counter) => counter.kind === "airplane",
  );
  if (!plane) return [];
  const effects: AbilityEffect[] = [];
  if (plane.position === owner.position) {
    effects.push(
      warp(owner.instanceId, track.finishPosition, trigger.abilityId),
    );
  }
  effects.push({
    type: "MOVE_COUNTER",
    counterId: plane.id,
    amount: 3,
    sourceAbilityId: trigger.abilityId,
  });
  if (plane.position + 3 === owner.position) {
    effects.push(
      warp(owner.instanceId, track.finishPosition, trigger.abilityId),
    );
  }
  return effects;
};

export const pilotShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track,
}) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  const plane = counterList(state).find(
    (counter) => counter.kind === "airplane",
  );
  const racer = racerOf(state, owner.instanceId);
  if (!plane || !racer || plane.position !== racer.position) return [];
  return [warp(owner.instanceId, track.finishPosition, trigger.abilityId)];
};

export const piranhaShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  return [
    eliminate(other.instanceId, trigger.abilityId),
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const pirateMove: AbilityHandler = ({ owner, trigger, state }) => {
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.instanceId);
  if (options.length === 0) return [];
  const chosen = asString(trigger.parameters.targetRacerId);
  if (chosen && options.includes(chosen)) {
    return [warp(chosen, owner.position, trigger.abilityId)];
  }
  return [
    requestChoice(
      owner,
      "Choose a racer to drag to your space.",
      options,
      "targetRacerId",
      trigger.abilityId,
    ),
  ];
};

export const plumberPlace: AbilityHandler = ({ owner, trigger, track }) =>
  spreadPositions(track.finishPosition, 6, 3).map((position) =>
    placeCounter(owner, "waste", position, trigger.abilityId),
  );

export const plumberTrap: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || position === undefined) return [];
  const counter = counterAt(state, "waste", position);
  if (!counter) return [];
  if (racerId === owner.instanceId) {
    return [
      {
        type: "REMOVE_COUNTER",
        counterId: counter.id,
        sourceAbilityId: trigger.abilityId,
      },
    ];
  }
  return [move(racerId, -2, trigger.abilityId, "PUSH")];
};

export const pollutionPlace: AbilityHandler = ({ owner, trigger, track }) =>
  spreadPositions(track.finishPosition, 5, 2).map((position) =>
    placeCounter(owner, "pollution", position, trigger.abilityId),
  );

export const pollutionTrap: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || position === undefined) return [];
  const counter = counterAt(state, "pollution", position);
  if (!counter) return [];
  const racer = racerOf(state, racerId);
  if (!racer) return [];
  return [
    {
      type: "REMOVE_COUNTER",
      counterId: counter.id,
      sourceAbilityId: trigger.abilityId,
    },
    {
      type: "REMOVE_POINTS",
      playerId: racer.ownerId,
      points: 1,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const poltergeistMove: AbilityHandler = ({ owner, trigger, state }) => {
  const leaders = leaderRacers(state);
  if (leaders.length === 0) return [];
  const leaderPosition = leaders[0]!.position;
  return [
    ...activeRacers(state)
      .filter((racer) => racer.instanceId !== owner.instanceId)
      .map((racer) =>
        warp(racer.instanceId, leaderPosition, trigger.abilityId),
      ),
    warp(owner.instanceId, leaderPosition, trigger.abilityId),
    move(owner.instanceId, 3, trigger.abilityId),
    skipMain(owner.instanceId, trigger.abilityId),
  ];
};

export const porcupineShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const others = sharers(state, owner.instanceId, event);
  return others.map((racer) =>
    move(racer.instanceId, -random.rollDie(6), trigger.abilityId, "PUSH"),
  );
};

export const poseidonPlace: AbilityHandler = ({
  owner,
  trigger,
  track,
  random,
}) => {
  const candidates: number[] = [];
  for (
    let position = owner.position + 1;
    position < track.finishPosition;
    position += 1
  ) {
    candidates.push(position);
  }
  if (candidates.length === 0) return [];
  const firstIndex =
    candidates.length === 1 ? 0 : random.rollDie(candidates.length) - 1;
  const first = candidates[firstIndex]!;
  const rest = candidates.filter((_, index) => index !== firstIndex);
  const positions = [first];
  if (rest.length > 0) {
    positions.push(
      rest[rest.length === 1 ? 0 : random.rollDie(rest.length) - 1]!,
    );
  }
  return positions.map((position) =>
    placeCounter(owner, "water", position, trigger.abilityId),
  );
};

export const poseidonSlow: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || racerId === owner.instanceId || position === undefined) {
    return [];
  }
  const counter = counterAt(state, "water", position);
  if (!counter) return [];
  return [move(racerId, -1, trigger.abilityId, "PUSH")];
};

export const postmanShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const given = asNumber(owner.temporaryData.postmanGiven) ?? 0;
  if (given >= 6) return [];
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  return [
    setTemp(owner.instanceId, "postmanGiven", given + 1, trigger.abilityId),
    adjustCounter(other.ownerId, "mail", 1, trigger.abilityId),
  ];
};

export const postmanFinish: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  if (!asString(event.data.racerId)) return [];
  if (owner.temporaryData.postmanPaid === true) return [];
  const given = asNumber(owner.temporaryData.postmanGiven) ?? 0;
  if (given < 6) return [];
  const effects: AbilityEffect[] = [
    setTemp(owner.instanceId, "postmanPaid", true, trigger.abilityId),
    award(owner.ownerId, 6, trigger.abilityId),
  ];
  for (const player of state.players) {
    if (player.id === owner.ownerId) continue;
    const mail = player.counters?.mail ?? 0;
    if (mail <= 0) continue;
    effects.push(
      award(player.id, mail, trigger.abilityId),
      adjustCounter(player.id, "mail", -mail, trigger.abilityId),
    );
  }
  return effects;
};

export const priestMove: AbilityHandler = ({ owner, trigger, state }) => {
  const last = lastPlaceRacers(state)[0];
  if (!last) return [];
  return [
    move(last.instanceId, 2, trigger.abilityId),
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const princeRoll: AbilityHandler = ({ owner, trigger, event }) => {
  if (asNumber(event.data.roll) !== 4) return [];
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const princessRoll: AbilityHandler = ({ owner, trigger, event }) => {
  if (asNumber(event.data.roll) !== 3) return [];
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const prisonerChoose: AbilityHandler = ({
  owner,
  trigger,
  state,
  abilitiesForRacer,
}) => {
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.instanceId);
  if (options.length === 0) return [];
  const chosen = asString(trigger.parameters.targetRacerId);
  if (!chosen || !options.includes(chosen)) {
    return [
      requestChoice(
        owner,
        "Choose a racer whose ability Prisoner borrows.",
        options,
        "targetRacerId",
        trigger.abilityId,
      ),
    ];
  }
  const target = racerOf(state, chosen);
  if (!target) return [];
  const abilityIds = abilitiesForRacer?.(target.racerId) ?? [];
  if (abilityIds.length === 0) return [];
  return [
    {
      type: "SET_ACTIVE_ABILITIES",
      racerInstanceId: owner.instanceId,
      abilityIds,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const professorRoll: AbilityHandler = ({ owner, trigger, random }) => {
  const d12 = random.rollDie(12);
  const d6 = random.rollDie(6);
  const difference = Math.abs(d12 - d6);
  const amount = d6 > d12 ? difference * 2 : difference;
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};

export const prometheusFollow: AbilityHandler = ({ owner, trigger, event }) => {
  if (asString(event.data.racerId) === owner.instanceId) return [];
  const from = asNumber(event.data.fromPosition);
  const to = asNumber(event.data.toPosition);
  if (from === undefined || to === undefined) return [];
  const delta = to - from;
  if (delta !== 1 && delta !== -1) return [];
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const prophetChoose: AbilityHandler = ({ owner, trigger, state }) => {
  const options = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) => racer.instanceId);
  if (options.length === 0) return [];
  const chosen = asString(trigger.parameters.targetRacerId);
  if (chosen && options.includes(chosen)) {
    return [
      setTemp(owner.instanceId, "prophetWinner", chosen, trigger.abilityId),
    ];
  }
  return [
    requestChoice(
      owner,
      "Predict the winner of this race.",
      options,
      "targetRacerId",
      trigger.abilityId,
    ),
  ];
};

export const prophetCheck: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track,
}) => {
  const predicted = asString(owner.temporaryData.prophetWinner);
  if (!predicted) return [];
  const finished = racerOf(state, asString(event.data.racerId));
  if (!finished || finished.instanceId !== predicted) return [];
  if (finished.finishPosition !== 1) return [];
  return [warp(owner.instanceId, track.finishPosition, trigger.abilityId)];
};

export const pteranodonFollow: AbilityHandler = ({ owner, trigger, event }) => {
  if (asString(event.data.racerId) === owner.instanceId) return [];
  const from = asNumber(event.data.fromPosition);
  const to = asNumber(event.data.toPosition);
  if (from === undefined || to === undefined) return [];
  const delta = to - from;
  if (delta !== 6 && delta !== -6) return [];
  return [move(owner.instanceId, delta, trigger.abilityId)];
};

/* ------------------------------------------------------------------------- *
 * Fan cards from pages 31-42.
 *
 * These cards use the same conservative interpretations as the earlier
 * batches: printed concepts that the engine does not model (the racer deck,
 * multiple tracks, end-of-race trading, draft-time powers) fall back to the
 * closest existing primitive or to a no-op. The approximations are listed in
 * `docs/custom-racers.md`.
 * ------------------------------------------------------------------------- */

function copyableAbilityIds(racerId: string): string[] {
  return ABILITY_DEFINITIONS.filter(
    (definition) =>
      definition.racerId === racerId &&
      definition.timing !== "before_race" &&
      definition.handler !== "copy_lead_ability",
  ).map((definition) => definition.id);
}

function randomEntry<T>(
  entries: readonly T[],
  random: { rollDie(sides?: number): number },
): T | undefined {
  if (entries.length === 0) return undefined;
  if (entries.length === 1) return entries[0];
  return entries[random.rollDie(entries.length) - 1];
}

function otherActiveRacers(
  state: { currentRace?: RaceState | null },
  racerInstanceId: string,
) {
  return activeRacers(state).filter(
    (racer) => racer.instanceId !== racerInstanceId,
  );
}

function lastPlaceRacer(
  state: { currentRace?: RaceState | null },
  excludeRacerInstanceId?: string,
) {
  return lastPlaceRacers(state).find(
    (racer) => racer.instanceId !== excludeRacerInstanceId,
  );
}

function battleStatus(
  random: { rollDie(sides?: number): number },
  bonus = 0,
): { attacker: number; defender: number; outcome: "win" | "lose" | "tie" } {
  const attacker = random.rollDie(6) + bonus;
  const defender = random.rollDie(6);
  return {
    attacker,
    defender,
    outcome: attacker > defender ? "win" : attacker < defender ? "lose" : "tie",
  };
}

export const puppeteerFinish: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const finishedId = asString(event.data.racerId);
  if (!finishedId || finishedId === owner.instanceId) return [];
  if (owner.finished) return [];
  const placement = state.currentRace?.placements.find(
    (entry) => entry.racerInstanceId === finishedId,
  );
  if (!placement || placement.position !== 1) return [];
  return [
    {
      type: "VOID_FINISH",
      racerInstanceId: finishedId,
      sourceAbilityId: trigger.abilityId,
      eliminate: true,
    },
  ];
};

export const queenTurn: AbilityHandler = ({ owner, trigger }) =>
  advanceInstead(owner.instanceId, 6, trigger.abilityId);

export const queenSix: AbilityHandler = ({ owner, trigger, event }) => {
  if (asNumber(event.data.roll) !== 6) return [];
  return [move(owner.instanceId, -4, trigger.abilityId)];
};

export const quetzalcoatlMove: AbilityHandler = ({
  owner,
  trigger,
  state,
  track,
}) => {
  const leader = leaderRacers(state)[0];
  if (!leader) return [];
  return [
    warp(
      owner.instanceId,
      nextMarkedSpace(leader.position, track.finishPosition),
      trigger.abilityId,
    ),
  ];
};

export const raStart: AbilityHandler = ({ owner, trigger, random }) => {
  const pool = ABILITY_DEFINITIONS.filter(
    (definition) =>
      definition.racerId !== owner.racerId &&
      definition.optional &&
      definition.timing !== "before_race" &&
      definition.handler !== "copy_lead_ability",
  ).map((definition) => definition.id);
  const picks: string[] = [];
  const remaining = [...new Set(pool)];
  while (picks.length < 2 && remaining.length > 0) {
    const index =
      remaining.length === 1 ? 0 : random.rollDie(remaining.length) - 1;
    picks.push(remaining.splice(index, 1)[0]!);
  }
  if (picks.length === 0) return [];
  return [
    {
      type: "SET_ACTIVE_ABILITIES",
      racerInstanceId: owner.instanceId,
      abilityIds: picks,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const rabbiTurn: AbilityHandler = ({ owner, trigger, state }) => {
  const last = lastPlaceRacer(state, owner.instanceId);
  if (!last) return [];
  return [
    move(last.instanceId, 3, trigger.abilityId),
    move(owner.instanceId, 2, trigger.abilityId),
  ];
};

export const rangerRoll: AbilityHandler = ({ owner, trigger, event }) => {
  const roll = asNumber(event.data.roll);
  if (roll !== 1 && roll !== 2) return [];
  return [
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount: 4,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const reaperTurn: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  const leaders = leaderRacers(state, owner.instanceId);
  const roll = random.rollDie(6);
  if (leaders.length === 0) {
    return [move(owner.instanceId, -roll, trigger.abilityId)];
  }
  const target = leaders[0]!;
  return [
    warp(owner.instanceId, target.position, trigger.abilityId),
    ...leaders.map((leader) => move(leader.instanceId, -roll, trigger.abilityId)),
  ];
};

export const rebelStart: AbilityHandler = ({ trigger, state }) =>
  state.players.map((player) => ({
    type: "ADJUST_PLAYER_COUNTER" as const,
    playerId: player.id,
    key: "cause",
    amount: 1,
    sourceAbilityId: trigger.abilityId,
  }));

export const rebelFinish: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const finishedId = asString(event.data.racerId);
  if (!finishedId) return [];
  const finished = racerOf(state, finishedId);
  if (!finished) return [];
  if (playerCounter(state, finished.ownerId, "cause") < 1) return [];
  return [
    adjustCounter(finished.ownerId, "cause", -1, trigger.abilityId),
    {
      type: "VOID_FINISH",
      racerInstanceId: finishedId,
      sourceAbilityId: trigger.abilityId,
      toPosition: Math.max(0, (state.currentRace?.racers.find(
        (racer) => racer.instanceId === finishedId,
      )?.position ?? 1) - 1),
    },
  ];
};

export const rhinocerosRoll: AbilityHandler = ({
  owner,
  trigger,
  event,
  random,
}) => {
  if (asNumber(event.data.roll) !== 1) return [];
  let total = 1;
  let rolled = 1;
  while (rolled === 1) {
    rolled = random.rollDie(6);
    total += rolled;
  }
  return [
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount: total,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

function highestScoringOpponent(
  state: { players: Array<{ id: string; score: number }> },
  ownerId: string,
) {
  return [...state.players]
    .filter((player) => player.id !== ownerId)
    .sort((left, right) => right.score - left.score)[0];
}

export const robberStart: AbilityHandler = ({ owner, trigger, state }) => {
  const target = highestScoringOpponent(state, owner.ownerId);
  if (!target) return [];
  return [
    { type: "REMOVE_POINTS", playerId: target.id, points: 2, sourceAbilityId: trigger.abilityId },
    award(owner.ownerId, 2, trigger.abilityId),
  ];
};

export const robinhoodStart: AbilityHandler = ({ owner, trigger, state }) => {
  const target = highestScoringOpponent(state, owner.ownerId);
  if (!target) return [];
  const recipient =
    state.players.find(
      (player) => player.id !== owner.ownerId && player.id !== target.id,
    ) ?? target;
  return [
    { type: "REMOVE_POINTS", playerId: target.id, points: 2, sourceAbilityId: trigger.abilityId },
    award(recipient.id, 1, trigger.abilityId),
    award(owner.ownerId, 1, trigger.abilityId),
  ];
};

export const robotStart: AbilityHandler = ({ owner, trigger, random }) => [
  setTemp(
    owner.instanceId,
    "robotDice",
    [random.rollDie(6), random.rollDie(6), random.rollDie(6)],
    trigger.abilityId,
  ),
  setTemp(owner.instanceId, "robotIndex", 0, trigger.abilityId),
];

export const robotTurn: AbilityHandler = ({ owner, trigger }) => {
  const dice = Array.isArray(owner.temporaryData.robotDice)
    ? owner.temporaryData.robotDice.filter(
        (entry): entry is number => typeof entry === "number",
      )
    : [];
  if (dice.length === 0) return [];
  const index = asNumber(owner.temporaryData.robotIndex) ?? 0;
  const die = dice[index % dice.length] ?? dice[0]!;
  return [
    setTemp(owner.instanceId, "robotIndex", index + 1, trigger.abilityId),
    ...advanceInstead(owner.instanceId, die, trigger.abilityId),
  ];
};

export const robotZombieStart: AbilityHandler = ({ owner, trigger, random }) => {
  const first = random.rollDie(6);
  const second = random.rollDie(6);
  const dice = first >= second ? [first, second] : [second, first];
  return [
    setTemp(owner.instanceId, "robotZombieDice", dice, trigger.abilityId),
    setTemp(owner.instanceId, "robotZombieIndex", 0, trigger.abilityId),
  ];
};

export const robotZombieTurn: AbilityHandler = ({ owner, trigger }) => {
  const dice = Array.isArray(owner.temporaryData.robotZombieDice)
    ? owner.temporaryData.robotZombieDice.filter(
        (entry): entry is number => typeof entry === "number",
      )
    : [];
  if (dice.length === 0) return [];
  const index = asNumber(owner.temporaryData.robotZombieIndex) ?? 0;
  const die = dice[index % dice.length] ?? dice[0]!;
  return [
    setTemp(
      owner.instanceId,
      "robotZombieIndex",
      index + 1,
      trigger.abilityId,
    ),
    ...advanceInstead(owner.instanceId, die, trigger.abilityId),
  ];
};

export const rocTurn: AbilityHandler = ({ owner, trigger, state }) => {
  const racers = activeRacers(state);
  const positions = [...new Set(racers.map((racer) => racer.position))].sort(
    (left, right) => right - left,
  );
  if (positions.length < 2) return [];
  if (owner.position !== Math.min(...positions)) return [];
  const secondPlace = racers.find((racer) => racer.position === positions[1]);
  if (!secondPlace) return [];
  return [warp(owner.instanceId, secondPlace.position, trigger.abilityId)];
};

export const rocUntouchable: AbilityHandler = () => [];

export const rogueTurn: AbilityHandler = ({ owner, trigger, state, track }) => {
  const existing = counterList(state).filter(
    (counter) => counter.kind === "rogue_trap",
  );
  if (existing.length > 0) return [];
  return spreadPositions(track.finishPosition, 2, 4).map((position) =>
    placeCounter(owner, "rogue_trap", position, trigger.abilityId),
  );
};

export const rogueTrap: AbilityHandler = ({ owner, trigger, event, state }) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || racerId === owner.instanceId || position === undefined) {
    return [];
  }
  const counter = counterAt(state, "rogue_trap", position);
  if (!counter) return [];
  return [
    {
      type: "REMOVE_COUNTER",
      counterId: counter.id,
      sourceAbilityId: trigger.abilityId,
    },
    move(racerId, -4, trigger.abilityId),
  ];
};

export const samuraiBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const battle = battleStatus(random);
  if (battle.outcome === "win") {
    return [move(owner.instanceId, 6, trigger.abilityId)];
  }
  if (battle.outcome === "lose") {
    return [move(other.instanceId, 6, trigger.abilityId)];
  }
  return [];
};

export const sandWormBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const battle = battleStatus(random);
  if (battle.outcome === "win") {
    return [
      eliminate(other.instanceId, trigger.abilityId),
      move(owner.instanceId, 3, trigger.abilityId),
    ];
  }
  if (battle.outcome === "lose") {
    return [move(other.instanceId, 3, trigger.abilityId)];
  }
  return [];
};

export const santaStart: AbilityHandler = ({ trigger, state }) =>
  state.players.map((player) => ({
    type: "ADJUST_PLAYER_COUNTER" as const,
    playerId: player.id,
    key: "santa_point",
    amount: 1,
    sourceAbilityId: trigger.abilityId,
  }));

export const santaShare: AbilityHandler = ({ owner, trigger, event, state }) => {
  const racerIds = asStringArray(event.data.racerIds);
  const race = state.currentRace;
  if (!race || racerIds.length < 2) return [];
  const ordered = [...racerIds].sort(
    (left, right) =>
      race.turnOrder.indexOf(racerOf(state, left)?.ownerId ?? "") -
      race.turnOrder.indexOf(racerOf(state, right)?.ownerId ?? ""),
  );
  const giverId = ordered[ordered.length - 1];
  const otherId = ordered.find((id) => id !== giverId);
  const giver = racerOf(state, giverId);
  const other = racerOf(state, otherId);
  if (!giver || !other) return [];
  if (playerCounter(state, giver.ownerId, "santa_point") < 1) return [];
  return [
    adjustCounter(giver.ownerId, "santa_point", -1, trigger.abilityId),
    adjustCounter(other.ownerId, "santa_point", 1, trigger.abilityId),
    move(giver.instanceId, 1, trigger.abilityId),
  ];
};

export const scarecrowModifier: AbilityHandler = ({ owner, trigger, event }) => {
  if (asString(event.data.targetRacerId) !== owner.instanceId) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: owner.instanceId,
      amount: -1,
      sourceAbilityId: trigger.abilityId,
      duration: "PERMANENT",
    },
  ];
};

export const scholarTurn: AbilityHandler = ({ owner, trigger, random }) => {
  const d6 = random.rollDie(6);
  const d10 = random.rollDie(10);
  const difference = Math.abs(d6 - d10);
  return advanceInstead(
    owner.instanceId,
    d6 > d10 ? difference * 2 : difference,
    trigger.abilityId,
  );
};

export const scientistShare: AbilityHandler = ({ owner, trigger, event, state }) => {
  const racerIds = asStringArray(event.data.racerIds);
  const first = racerOf(state, racerIds[0]);
  const second = racerOf(state, racerIds[1]);
  if (!first || !second) return [];
  return [
    {
      type: "SWAP_RACER_OWNERS",
      firstRacerInstanceId: first.instanceId,
      secondRacerInstanceId: second.instanceId,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const scorpionWatch: AbilityHandler = ({ owner, trigger, event }) => {
  const racerId = asString(event.data.racerId);
  if (!racerId || racerId === owner.instanceId) return [];
  const position = asNumber(event.data.position);
  if (position !== owner.position + 1) return [];
  return [move(racerId, -3, trigger.abilityId)];
};

export const scoutDraft: AbilityHandler = () => [];

export const securityGuardBlock: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  if (asString(event.data.passedRacerId) !== owner.instanceId) return [];
  const passerId = asString(event.data.racerId);
  const passer = racerOf(state, passerId);
  if (!passer) return [];
  const roll = state.currentRace?.lastRoll;
  if (roll === 3 || roll === 4) return [];
  if (roll === undefined || roll === null) return [];
  return [warp(passer.instanceId, owner.position, trigger.abilityId)];
};

export const seerGuess: AbilityHandler = ({ owner, trigger, random }) => [
  setTemp(owner.instanceId, "seerGuess", random.rollDie(6), trigger.abilityId),
];

export const seerCheck: AbilityHandler = ({ owner, trigger, event }) => {
  const guess = asNumber(owner.temporaryData.seerGuess);
  if (guess === undefined) return [];
  if (asNumber(event.data.roll) !== guess) return [];
  return [move(owner.instanceId, 3, trigger.abilityId)];
};

export const sergeantNotRaced: AbilityHandler = () => [];

export const shadeTurn: AbilityHandler = ({ owner, trigger, state }) => {
  const leader = leaderRacers(state, owner.instanceId)[0];
  if (!leader) return [];
  return [warp(owner.instanceId, Math.max(0, leader.position - 1), trigger.abilityId)];
};

export const shamanTurn: AbilityHandler = ({ owner, trigger, state }) => {
  const behind = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId && racer.position < owner.position,
  );
  if (behind.length === 0) return [];
  return [
    ...behind.map((racer) => warp(racer.instanceId, owner.position, trigger.abilityId)),
    move(owner.instanceId, 3, trigger.abilityId),
  ];
};

export const shapeshifterStart: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  const pool = otherActiveRacers(state, owner.instanceId).map(
    (racer) => racer.racerId,
  );
  const picks: string[] = [];
  while (picks.length < 5 && pool.length > 0) {
    const index = pool.length === 1 ? 0 : random.rollDie(pool.length) - 1;
    picks.push(pool.splice(index, 1)[0]!);
  }
  return [
    setTemp(owner.instanceId, "shapeshifterPicks", picks, trigger.abilityId),
    setTemp(owner.instanceId, "shapeshifterIndex", 0, trigger.abilityId),
  ];
};

export const shapeshifterTurn: AbilityHandler = ({
  owner,
  trigger,
  state,
}) => {
  const picks = asStringArray(owner.temporaryData.shapeshifterPicks);
  if (picks.length === 0) return [];
  const index = asNumber(owner.temporaryData.shapeshifterIndex) ?? 0;
  let racerId: string | undefined;
  if (index < picks.length) {
    racerId = picks[index];
  } else {
    const requested = asString(trigger.parameters.targetRacerId);
    racerId = picks.includes(requested ?? "") ? requested : undefined;
    if (!racerId) {
      return [
        requestChoice(
          owner,
          "Choose which of the five shapeshifted racers to copy.",
          picks,
          "targetRacerId",
          trigger.abilityId,
        ),
      ];
    }
  }
  const abilityIds = copyableAbilityIds(racerId!);
  if (abilityIds.length === 0) return [];
  return [
    {
      type: "SET_ACTIVE_ABILITIES",
      racerInstanceId: owner.instanceId,
      abilityIds,
      sourceAbilityId: trigger.abilityId,
    },
    ...(index < picks.length
      ? [setTemp(owner.instanceId, "shapeshifterIndex", index + 1, trigger.abilityId)]
      : []),
  ];
};

export const sharkTurn: AbilityHandler = ({ owner, trigger, state }) => {
  const ahead = nearestAhead(state, owner.position, owner.instanceId);
  if (!ahead) return [];
  return [warp(owner.instanceId, Math.max(0, ahead.position - 1), trigger.abilityId)];
};

export const sharkShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  return [
    eliminate(other.instanceId, trigger.abilityId),
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const shogunTurn: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(12);
  return advanceInstead(
    owner.instanceId,
    roll === 12 ? roll : Math.floor(roll / 2),
    trigger.abilityId,
  );
};

export const silverbackTurn: AbilityHandler = ({ owner, trigger, random }) => {
  const first = random.rollDie(8);
  const second = random.rollDie(8);
  const total =
    first === second || (first >= 7 && second >= 7) ? 0 : first + second;
  return advanceInstead(owner.instanceId, total, trigger.abilityId);
};

export const sirenTurn: AbilityHandler = ({ owner, trigger, state }) =>
  otherActiveRacers(state, owner.instanceId).map((racer) =>
    move(
      racer.instanceId,
      racer.position > owner.position
        ? -1
        : racer.position < owner.position
          ? 1
          : 0,
      trigger.abilityId,
    ),
  );

export const skeletonTurn: AbilityHandler = ({ owner, trigger }) => {
  if (owner.temporaryData.skeletonPenalty === true) {
    return [
      setTemp(owner.instanceId, "skeletonPenalty", false, trigger.abilityId),
      ...advanceInstead(owner.instanceId, 2, trigger.abilityId),
    ];
  }
  return [
    ...advanceInstead(owner.instanceId, 6, trigger.abilityId),
    setTemp(owner.instanceId, "skeletonPenalty", true, trigger.abilityId),
  ];
};

export const skeletonShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.length === 0) return [];
  return [
    ...others.map((racer) => eliminate(racer.instanceId, trigger.abilityId)),
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const slothTurn: AbilityHandler = ({ owner, trigger }) =>
  advanceInstead(owner.instanceId, 1, trigger.abilityId);

export const slothShare: AbilityHandler = ({ owner, trigger }) => [
  move(owner.instanceId, 12, trigger.abilityId),
];

export const snailTurn: AbilityHandler = ({ owner, trigger }) =>
  advanceInstead(owner.instanceId, 1, trigger.abilityId);

export const snailOne: AbilityHandler = ({ owner, trigger, event }) => {
  if (asNumber(event.data.roll) !== 1) return [];
  return [move(owner.instanceId, 3, trigger.abilityId)];
};

export const snakeCharmerTrack: AbilityHandler = () => [];

export const snekHalve: AbilityHandler = ({ owner, trigger, event }) => {
  const roll = asNumber(event.data.roll);
  if (roll === undefined) return [];
  return [
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount: Math.ceil(roll / 2),
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const sniperTurn: AbilityHandler = ({ owner, trigger, track }) => [
  {
    type: "REMOVE_COUNTER",
    kind: "sniper_target",
    sourceAbilityId: trigger.abilityId,
  },
  placeCounter(
    owner,
    "sniper_target",
    Math.min(owner.position + 4, Math.max(1, track.finishPosition - 1)),
    trigger.abilityId,
  ),
];

export const sniperTrap: AbilityHandler = ({ trigger, event, state }) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || position === undefined) return [];
  const counter = counterAt(state, "sniper_target", position);
  if (!counter) return [];
  return [
    eliminate(racerId, trigger.abilityId),
    {
      type: "REMOVE_COUNTER",
      counterId: counter.id,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const snowmanStart: AbilityHandler = ({ owner, trigger }) => [
  adjustCounter(owner.ownerId, "snowman_points", 8, trigger.abilityId),
];

export const snowmanTurn: AbilityHandler = ({ owner, trigger, state }) => {
  const remaining = playerCounter(state, owner.ownerId, "snowman_points");
  if (remaining < 1) return [];
  return [adjustCounter(owner.ownerId, "snowman_points", -1, trigger.abilityId)];
};

export const snowmanFinish: AbilityHandler = ({ owner, trigger, state }) => {
  const remaining = playerCounter(state, owner.ownerId, "snowman_points");
  if (remaining < 1) return [];
  return [
    award(owner.ownerId, remaining, trigger.abilityId),
    adjustCounter(owner.ownerId, "snowman_points", -remaining, trigger.abilityId),
  ];
};

export const soldierStart: AbilityHandler = ({ owner, trigger }) => [
  adjustCounter(owner.ownerId, "soldier_ammo", 6, trigger.abilityId),
];

export const soldierTurn: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  const ammo = playerCounter(state, owner.ownerId, "soldier_ammo");
  if (ammo < 1) return [];
  const roll = random.rollDie(6);
  const targets = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      racer.position > owner.position &&
      racer.position <= owner.position + roll,
  );
  return [
    ...targets.map((racer) => move(racer.instanceId, -1, trigger.abilityId)),
    adjustCounter(owner.ownerId, "soldier_ammo", -1, trigger.abilityId),
  ];
};

export const sorcererTurn: AbilityHandler = ({ owner, trigger, random }) => {
  const first = random.rollDie(10);
  const second = random.rollDie(10);
  if (first === second || (first > 7 && second > 7)) {
    return advanceInstead(owner.instanceId, 0, trigger.abilityId);
  }
  return advanceInstead(
    owner.instanceId,
    Math.max(first, second),
    trigger.abilityId,
  );
};

export const sorceressTurn: AbilityHandler = ({ owner, trigger, random }) => {
  const first = random.rollDie(6);
  const second = random.rollDie(6);
  if (first === second) {
    return advanceInstead(owner.instanceId, 0, trigger.abilityId);
  }
  return advanceInstead(
    owner.instanceId,
    Math.max(first, second),
    trigger.abilityId,
  );
};

export const spectreStart: AbilityHandler = ({ owner, trigger, track }) =>
  spreadPositions(track.finishPosition, 5, 2).map((position, index) => ({
    type: "PLACE_COUNTER" as const,
    kind: "spectre",
    position,
    sourceAbilityId: trigger.abilityId,
    ownerRacerId: owner.instanceId,
    data: { order: index + 1 },
  }));

export const spectreShare: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  const position = asNumber(event.data.position);
  if (position === undefined) return [];
  const counter = counterAt(state, "spectre", position);
  if (!counter) return [];
  const order = asNumber(counter.data?.order) ?? 1;
  const next = counterList(state).find(
    (candidate) =>
      candidate.kind === "spectre" &&
      asNumber(candidate.data?.order) === order + 1,
  );
  if (!next) return [];
  return [
    warp(
      owner.instanceId,
      Math.max(0, next.position - 1),
      trigger.abilityId,
    ),
  ];
};

export const sphinxShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const picked = random.rollDie(6);
  const guessesHigh = random.rollDie(2) === 1;
  const inside = guessesHigh ? picked >= 4 : picked <= 3;
  return [
    move(
      inside ? other.instanceId : owner.instanceId,
      3,
      trigger.abilityId,
    ),
  ];
};

export const tankShare: AbilityHandler = ({ owner, trigger, event, state }) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  return [
    eliminate(other.instanceId, trigger.abilityId),
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const tankAhead: AbilityHandler = ({ owner, trigger, event, state }) => {
  const racerId = asString(event.data.racerId);
  if (!racerId || racerId === owner.instanceId) return [];
  const racer = racerOf(state, racerId);
  if (!racer) return [];
  if (
    racer.position !== owner.position + 1 &&
    racer.position !== owner.position + 2
  ) {
    return [];
  }
  return [
    eliminate(racer.instanceId, trigger.abilityId),
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const tarantulaTurn: AbilityHandler = ({ owner, trigger, random }) =>
  advanceInstead(owner.instanceId, random.rollDie(8), trigger.abilityId);

export const tarasqueMarked: AbilityHandler = ({ owner, trigger, state }) => {
  const others = otherActiveRacers(state, owner.instanceId);
  if (others.length === 0) return [];
  return [
    ...others.map((racer) => eliminate(racer.instanceId, trigger.abilityId)),
    move(owner.instanceId, others.length, trigger.abilityId),
  ];
};

export const tenguMarked: AbilityHandler = ({ owner, trigger, track }) => {
  const next = nextMarkedSpace(owner.position, track.finishPosition);
  if (next <= owner.position) return [];
  return [warp(owner.instanceId, Math.max(0, next - 1), trigger.abilityId)];
};

export const thiefStart: AbilityHandler = ({ owner, trigger, state }) => {
  const target = highestScoringOpponent(state, owner.ownerId);
  if (!target) return [];
  return [
    { type: "REMOVE_POINTS", playerId: target.id, points: 1, sourceAbilityId: trigger.abilityId },
    award(owner.ownerId, 1, trigger.abilityId),
  ];
};

export const tigerStart: AbilityHandler = ({ owner, trigger, track }) =>
  spreadPositions(track.finishPosition, 8, 1).map((position) =>
    placeCounter(owner, "tiger_food", position, trigger.abilityId),
  );

export const tigerShare: AbilityHandler = ({ owner, trigger, event, state }) => {
  const racerIds = asStringArray(event.data.racerIds);
  const position = asNumber(event.data.position);
  if (position === undefined) return [];
  const counter = counterAt(state, "tiger_food", position);
  if (!counter) return [];
  if (racerIds.includes(owner.instanceId)) {
    return [
      adjustCounter(owner.ownerId, "food", 1, trigger.abilityId),
      {
        type: "REMOVE_COUNTER",
        counterId: counter.id,
        sourceAbilityId: trigger.abilityId,
      },
    ];
  }
  if (racerIds.length > 0) {
    return [
      {
        type: "REMOVE_COUNTER",
        counterId: counter.id,
        sourceAbilityId: trigger.abilityId,
      },
    ];
  }
  return [];
};

export const titanTurn: AbilityHandler = ({ owner, trigger, random }) =>
  advanceInstead(owner.instanceId, random.rollDie(10), trigger.abilityId);

export const titanShare: AbilityHandler = ({ owner, trigger }) => [
  move(owner.instanceId, -3, trigger.abilityId),
];

export const treantTurn: AbilityHandler = ({ owner, trigger }) => [
  setTemp(owner.instanceId, "treantChaining", true, trigger.abilityId),
  move(owner.instanceId, 1, trigger.abilityId),
];

export const treantStop: AbilityHandler = ({ owner, trigger, event }) => {
  if (owner.temporaryData.treantChaining !== true) return [];
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  const position = asNumber(event.data.position);
  if (position === undefined) return [];
  const shared = asStringArray(event.data.sharedWithRacerIds);
  if (position % 5 === 0 || shared.length > 0) {
    return [move(owner.instanceId, 1, trigger.abilityId)];
  }
  return [
    setTemp(owner.instanceId, "treantChaining", false, trigger.abilityId),
  ];
};

export const trebuchetWatch: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || racerId === owner.instanceId || position === undefined) {
    return [];
  }
  if (position <= owner.position) return [];
  const racer = racerOf(state, racerId);
  if (!racer) return [];
  return [
    eliminate(racer.instanceId, trigger.abilityId),
    warp(owner.instanceId, Math.max(0, position - 1), trigger.abilityId),
  ];
};

export const treeFrogTurn: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(12);
  return advanceInstead(
    owner.instanceId,
    roll % 2 === 1 ? roll : 0,
    trigger.abilityId,
  );
};

export const trexStart: AbilityHandler = ({ owner, trigger }) => {
  if (owner.temporaryData.trexCooldown === true) {
    return [
      setTemp(owner.instanceId, "trexCooldown", false, trigger.abilityId),
      setTemp(owner.instanceId, "trexBlocked", true, trigger.abilityId),
    ];
  }
  return [setTemp(owner.instanceId, "trexBlocked", false, trigger.abilityId)];
};

export const trexTurn: AbilityHandler = ({ owner, trigger }) => {
  if (owner.temporaryData.trexBlocked === true) return [];
  return [
    ...advanceInstead(owner.instanceId, 5, trigger.abilityId),
    setTemp(owner.instanceId, "trexCooldown", true, trigger.abilityId),
  ];
};

export const trexShare: AbilityHandler = ({ owner, trigger, event, state }) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.length === 0) return [];
  return [
    ...others.map((racer) => eliminate(racer.instanceId, trigger.abilityId)),
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const triceratopsFollow: AbilityHandler = ({
  owner,
  trigger,
  event,
}) => {
  if (asString(event.data.racerId) === owner.instanceId) return [];
  const from = asNumber(event.data.fromPosition);
  const to = asNumber(event.data.toPosition);
  if (from === undefined || to === undefined) return [];
  const delta = to - from;
  if (delta !== 3 && delta !== -3) return [];
  return [move(owner.instanceId, delta, trigger.abilityId)];
};

export const trollShare: AbilityHandler = ({ owner, trigger, event, state }) =>
  sharers(state, owner.instanceId, event).map((racer) =>
    move(racer.instanceId, -1, trigger.abilityId),
  );

export const turtleTurnEnd: AbilityHandler = ({ owner, trigger, event, track }) => {
  if (asNumber(event.data.endPosition) !== 15) return [];
  return [warp(owner.instanceId, track.finishPosition, trigger.abilityId)];
};

export const tutankhamunShare: AbilityHandler = ({ owner, trigger, track }) => {
  if (owner.position % 5 === 0) {
    return [warp(owner.instanceId, track.finishPosition, trigger.abilityId)];
  }
  return [move(owner.instanceId, 2, trigger.abilityId)];
};

export const twinsiesStart: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  const candidates = otherActiveRacers(state, owner.instanceId);
  const chosen = randomEntry(candidates, random);
  if (!chosen) return [];
  const abilityIds = copyableAbilityIds(chosen.racerId);
  if (abilityIds.length === 0) return [];
  return [
    {
      type: "SET_ACTIVE_ABILITIES",
      racerInstanceId: owner.instanceId,
      abilityIds,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const unicornTurn: AbilityHandler = ({
  owner,
  trigger,
  state,
  abilitiesForRacer,
}) => {
  const positions = activeRacers(state).map((racer) => racer.position);
  if (positions.length === 0) return [];
  if (owner.position === Math.min(...positions)) {
    return advanceInstead(owner.instanceId, 2, trigger.abilityId);
  }
  const last = lastPlaceRacer(state, owner.instanceId);
  if (!last) return [];
  const abilityIds = abilitiesForRacer?.(last.racerId) ?? [];
  if (abilityIds.length === 0) return [];
  return [
    {
      type: "SET_ACTIVE_ABILITIES",
      racerInstanceId: owner.instanceId,
      abilityIds,
      sourceAbilityId: trigger.abilityId,
    },
    setTemp(
      owner.instanceId,
      "copyAbilitiesUntilTurnStart",
      true,
      trigger.abilityId,
    ),
  ];
};

export const valkyrieShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (racerIds.length < 2) return [];
  const victimId = racerIds[random.rollDie(racerIds.length) - 1]!;
  const survivors = [
    ...racerIds.filter((id) => id !== victimId),
    ...(owner.instanceId === victimId ? [] : [owner.instanceId]),
  ].filter((id, index, all) => all.indexOf(id) === index);
  return [
    eliminate(victimId, trigger.abilityId),
    ...survivors.map((id) => move(id, 2, trigger.abilityId)),
  ];
};

export const vampireReroll: AbilityHandler = ({ owner, trigger, random }) => [
  {
    type: "SET_MAIN_MOVE_AMOUNT",
    racerInstanceId: owner.instanceId,
    amount: random.rollDie(6),
    sourceAbilityId: trigger.abilityId,
  },
];

export const vampireShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  abilitiesForRacer,
}) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.length === 0) return [];
  const abilityIds = abilitiesForRacer?.(owner.racerId) ?? [];
  if (abilityIds.length === 0) return [];
  return others.map((racer) => ({
    type: "SET_ACTIVE_ABILITIES" as const,
    racerInstanceId: racer.instanceId,
    abilityIds,
    sourceAbilityId: trigger.abilityId,
  }));
};

export const vampiressTurn: AbilityHandler = ({ owner, trigger, random }) =>
  advanceInstead(
    owner.instanceId,
    Math.max(random.rollDie(6), random.rollDie(6)),
    trigger.abilityId,
  );

export const vampiressShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  abilitiesForRacer,
}) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.length === 0) return [];
  const abilityIds = abilitiesForRacer?.(owner.racerId) ?? [];
  if (abilityIds.length === 0) return [];
  return others.map((racer) => ({
    type: "SET_ACTIVE_ABILITIES" as const,
    racerInstanceId: racer.instanceId,
    abilityIds,
    sourceAbilityId: trigger.abilityId,
  }));
};

export const velociraptorShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.length === 0) return [];
  const effects: AbilityEffect[] = [];
  for (const racer of others) {
    if (playerCounter(state, racer.ownerId, "hunt") > 0) {
      effects.push(eliminate(racer.instanceId, trigger.abilityId));
    } else {
      effects.push(adjustCounter(racer.ownerId, "hunt", 1, trigger.abilityId));
    }
  }
  effects.push(move(owner.instanceId, 1, trigger.abilityId));
  return effects;
};

export const viceroyStart: AbilityHandler = ({ owner, trigger, random }) => [
  setTemp(owner.instanceId, "viceroyNumber", random.rollDie(6), trigger.abilityId),
  setTemp(owner.instanceId, "viceroyPoints", 0, trigger.abilityId),
  setTemp(owner.instanceId, "viceroyDirection", 1, trigger.abilityId),
];

export const viceroyRoll: AbilityHandler = ({ owner, trigger, event }) => {
  const chosen = asNumber(owner.temporaryData.viceroyNumber);
  if (chosen === undefined || asNumber(event.data.roll) !== chosen) return [];
  const points = asNumber(owner.temporaryData.viceroyPoints) ?? 0;
  let direction = asNumber(owner.temporaryData.viceroyDirection) ?? 1;
  if (points >= 6) direction = -1;
  if (points <= 0) direction = 1;
  const next = Math.max(0, Math.min(6, points + direction));
  return [
    setTemp(owner.instanceId, "viceroyPoints", next, trigger.abilityId),
    setTemp(owner.instanceId, "viceroyDirection", direction, trigger.abilityId),
  ];
};

export const viceroyFinish: AbilityHandler = ({ owner, trigger, state }) => {
  const points = asNumber(owner.temporaryData.viceroyPoints) ?? 0;
  if (points < 1) return [];
  return [
    award(owner.ownerId, points, trigger.abilityId),
    setTemp(owner.instanceId, "viceroyPoints", 0, trigger.abilityId),
  ];
};

export const vikingBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const battle = battleStatus(random);
  if (battle.outcome === "win") {
    return [
      move(owner.instanceId, 2, trigger.abilityId),
      move(other.instanceId, -1, trigger.abilityId),
    ];
  }
  if (battle.outcome === "lose") {
    return [move(other.instanceId, 1, trigger.abilityId)];
  }
  return [];
};

export const vultureTurn: AbilityHandler = ({ owner, trigger, random }) => {
  const cost = random.rollDie(3);
  return advanceInstead(owner.instanceId, cost * 2, trigger.abilityId);
};

export const wackyTurn: AbilityHandler = ({ owner, trigger, state }) => {
  const ahead = activeRacers(state).find(
    (racer) => racer.position === owner.position + 1,
  );
  const behind = activeRacers(state).find(
    (racer) => racer.position === owner.position - 1,
  );
  return [
    ...(ahead ? [move(ahead.instanceId, 1, trigger.abilityId)] : []),
    ...(behind ? [move(behind.instanceId, -1, trigger.abilityId)] : []),
  ];
};

function warBattles(
  owner: { instanceId: string; ownerId: string },
  state: { currentRace?: RaceState | null },
  random: { rollDie(sides?: number): number },
  sourceAbilityId: string,
): AbilityEffect[] {
  const wins = otherActiveRacers(state, owner.instanceId).reduce(
    (total, other) => {
      const battle = battleStatus(random);
      return total + (battle.outcome === "win" ? 1 : 0);
    },
    0,
  );
  return wins > 0 ? [move(owner.instanceId, wins, sourceAbilityId)] : [];
}

export const warStart: AbilityHandler = ({ owner, trigger, state, random }) =>
  warBattles(owner, state, random, trigger.abilityId);

export const warMarked: AbilityHandler = ({ owner, trigger, state, random }) =>
  warBattles(owner, state, random, trigger.abilityId);

export const warriorBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const battle = battleStatus(random);
  if (battle.outcome === "win") {
    return [move(owner.instanceId, 5, trigger.abilityId)];
  }
  if (battle.outcome === "lose") {
    return [move(owner.instanceId, -3, trigger.abilityId)];
  }
  return [];
};

export const washingtonTurn: AbilityHandler = ({ owner, trigger }) => {
  if (!String(owner.position).includes("1")) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: owner.instanceId,
      amount: 1,
      sourceAbilityId: trigger.abilityId,
      duration: "TURN",
    },
  ];
};

export const waterStart: AbilityHandler = ({ owner, trigger, track }) =>
  spreadPositions(track.finishPosition, 6, 2).map((position) =>
    placeCounter(owner, "water", position, trigger.abilityId),
  );

export const waterMove: AbilityHandler = ({ owner, trigger, event, state }) => {
  const roll = asNumber(event.data.roll);
  if (roll === undefined) return [];
  const skipped = counterList(state).filter(
    (counter) =>
      counter.kind === "water" &&
      counter.position > owner.position &&
      counter.position <= owner.position + roll,
  ).length;
  return [
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount: roll + skipped,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const weevilShare: AbilityHandler = ({ owner, trigger, random }) => [
  move(owner.instanceId, random.rollDie(6), trigger.abilityId),
];

export const wendigoBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const battle = battleStatus(random);
  if (battle.outcome === "win") {
    return [
      {
        type: "REMOVE_POINTS",
        playerId: other.ownerId,
        points: 1,
        sourceAbilityId: trigger.abilityId,
      },
      award(owner.ownerId, 1, trigger.abilityId),
      move(other.instanceId, -1, trigger.abilityId),
    ];
  }
  if (battle.outcome === "lose") {
    return [move(other.instanceId, 8, trigger.abilityId)];
  }
  return [];
};

export const werewolfModifier: AbilityHandler = ({ owner, trigger, event }) => {
  if (asString(event.data.targetRacerId) !== owner.instanceId) return [];
  if (owner.position < 15) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: owner.instanceId,
      amount: 2,
      sourceAbilityId: trigger.abilityId,
      duration: "PERMANENT",
    },
  ];
};

function setAbilitiesDisabled(
  state: { currentRace?: RaceState | null },
  ownerRacerId: string,
  disabled: boolean,
  sourceAbilityId: string,
): AbilityEffect[] {
  return otherActiveRacers(state, ownerRacerId).map((racer) =>
    setTemp(racer.instanceId, "abilitiesDisabled", disabled, sourceAbilityId),
  );
}

export const wispTurn: AbilityHandler = ({ owner, trigger, state }) => [
  ...setAbilitiesDisabled(state, owner.instanceId, true, trigger.abilityId),
];

export const wispEnd: AbilityHandler = ({ owner, trigger, state }) => {
  if (owner.temporaryData.wispFinished === true) return [];
  return setAbilitiesDisabled(state, owner.instanceId, false, trigger.abilityId);
};

export const wispFinish: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  return [
    setTemp(owner.instanceId, "wispFinished", true, trigger.abilityId),
    ...setAbilitiesDisabled(state, owner.instanceId, true, trigger.abilityId),
  ];
};

export const witchPass: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (asString(event.data.passedRacerId) !== owner.instanceId) return [];
  const passer = racerOf(state, asString(event.data.racerId));
  if (!passer || passer.instanceId === owner.instanceId) return [];
  return [
    setTemp(passer.instanceId, "skipNextTurn", true, trigger.abilityId),
    move(owner.instanceId, -1, trigger.abilityId),
  ];
};

export const wizardTurn: AbilityHandler = ({
  owner,
  trigger,
  state,
  random,
}) => {
  const roll = random.rollDie(6);
  const targets = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      racer.position === owner.position + roll,
  );
  return targets.map((racer) => move(racer.instanceId, -3, trigger.abilityId));
};

export const wolfTurn: AbilityHandler = ({ owner, trigger, state }) => {
  const food = playerCounter(state, owner.ownerId, "wolf_food");
  return [
    adjustCounter(
      owner.ownerId,
      "wolf_food",
      food >= 10 ? -1 : 1,
      trigger.abilityId,
    ),
  ];
};

export const wraithTurn: AbilityHandler = ({ owner, trigger, state }) => {
  const leader = leaderRacers(state, owner.instanceId)[0];
  if (!leader) return [];
  return [warp(owner.instanceId, leader.position, trigger.abilityId)];
};

export const wrestlerStart: AbilityHandler = ({ owner, trigger }) => [
  adjustCounter(owner.ownerId, "chair", 5, trigger.abilityId),
];

export const wrestlerBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const chairs = playerCounter(state, owner.ownerId, "chair");
  const bonus = chairs > 0 ? 1 : 0;
  const effects: AbilityEffect[] =
    bonus > 0
      ? [adjustCounter(owner.ownerId, "chair", -1, trigger.abilityId)]
      : [];
  const battle = battleStatus(random, bonus);
  if (battle.outcome === "win") {
    return [...effects, move(owner.instanceId, 2, trigger.abilityId)];
  }
  if (battle.outcome === "lose") {
    return [...effects, move(owner.instanceId, -2, trigger.abilityId)];
  }
  return effects;
};

export const yamaShare: AbilityHandler = ({ owner, trigger, event, state }) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.length === 0) return [];
  return [
    ...others.map((racer) => eliminate(racer.instanceId, trigger.abilityId)),
    move(owner.instanceId, 1, trigger.abilityId),
  ];
};

export const yetiTurn: AbilityHandler = ({ owner, trigger, random }) => {
  const rolls = [random.rollDie(8), random.rollDie(10), random.rollDie(12)];
  return advanceInstead(
    owner.instanceId,
    Math.min(...rolls),
    trigger.abilityId,
  );
};

export const zartanMarked: AbilityHandler = ({ owner, trigger, state }) => {
  const destination = Math.max(0, Math.floor((owner.position - 1) / 5) * 5);
  const others = otherActiveRacers(state, owner.instanceId);
  if (others.length === 0) return [];
  return others.map((racer) =>
    warp(racer.instanceId, destination, trigger.abilityId),
  );
};

export const zebraTurn: AbilityHandler = ({ owner, trigger, random }) => {
  const roll = random.rollDie(20);
  return advanceInstead(
    owner.instanceId,
    roll % 2 === 1 ? roll : 0,
    trigger.abilityId,
  );
};

export const zephyrusTurn: AbilityHandler = ({ owner, trigger, random }) => {
  const first = random.rollDie(6);
  const second = random.rollDie(6);
  const total = first + second;
  const qualifies =
    first === second || total === 7 || total === 12;
  return advanceInstead(
    owner.instanceId,
    qualifies ? total : 1,
    trigger.abilityId,
  );
};

export const zombieTurn: AbilityHandler = ({ owner, trigger }) =>
  advanceInstead(owner.instanceId, 3, trigger.abilityId);

export const zombieShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  abilitiesForRacer,
}) => {
  const others = sharers(state, owner.instanceId, event);
  if (others.length === 0) return [];
  const abilityIds = abilitiesForRacer?.(owner.racerId) ?? [];
  if (abilityIds.length === 0) return [];
  return others.map((racer) => ({
    type: "SET_ACTIVE_ABILITIES" as const,
    racerInstanceId: racer.instanceId,
    abilityIds,
    sourceAbilityId: trigger.abilityId,
  }));
};

export const zeusStart: AbilityHandler = ({ owner, trigger, track }) =>
  spreadPositions(track.finishPosition, 4, 2).map((position) =>
    placeCounter(owner, "lightning", position, trigger.abilityId),
  );

export const zeusTrap: AbilityHandler = ({ owner, trigger, event, state }) => {
  const racerId = asString(event.data.racerId);
  const position = asNumber(event.data.position);
  if (!racerId || racerId === owner.instanceId || position === undefined) {
    return [];
  }
  const counter = counterAt(state, "lightning", position);
  if (!counter) return [];
  return [
    eliminate(racerId, trigger.abilityId),
    move(owner.instanceId, 4, trigger.abilityId),
    {
      type: "REMOVE_COUNTER",
      counterId: counter.id,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const spySelect: AbilityHandler = () => [];


export const spiderTurn: AbilityHandler = ({ owner, trigger, random }) =>
  advanceInstead(
    owner.instanceId,
    Math.max(0, random.rollDie(8) - 1),
    trigger.abilityId,
  );

export const spiritTurn: AbilityHandler = ({ owner, trigger, state }) => {
  const options = otherActiveRacers(state, owner.instanceId).map(
    (racer) => racer.instanceId,
  );
  if (options.length === 0) return [];
  const chosen = asString(trigger.parameters.targetRacerId);
  if (!chosen || !options.includes(chosen)) {
    return [
      requestChoice(
        owner,
        "Choose a racer to move back 4 before Spirit advances 4.",
        options,
        "targetRacerId",
        trigger.abilityId,
      ),
    ];
  }
  return [
    move(chosen, -4, trigger.abilityId),
    move(owner.instanceId, 4, trigger.abilityId),
  ];
};

export const sportsFanModifier: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const targetId = asString(event.data.targetRacerId);
  if (!targetId) return [];
  if (targetId === owner.instanceId) {
    const behind = otherActiveRacers(state, owner.instanceId).filter(
      (racer) => racer.position < owner.position,
    ).length;
    if (behind === 0) return [];
    return [
      {
        type: "MODIFY_MAIN_MOVE",
        racerInstanceId: owner.instanceId,
        amount: behind,
        sourceAbilityId: trigger.abilityId,
        duration: "PERMANENT",
      },
    ];
  }
  const target = racerOf(state, targetId);
  if (!target || target.position >= owner.position) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: target.instanceId,
      amount: 2,
      sourceAbilityId: trigger.abilityId,
      duration: "PERMANENT",
    },
  ];
};

export const spriteTurn: AbilityHandler = ({ owner, trigger, random }) => {
  const last = asNumber(owner.temporaryData.spriteLast);
  const options = [1, 2, 3, 4, 5].filter((amount) => amount !== last);
  const amount = options[random.rollDie(options.length) - 1] ?? 1;
  return [
    setTemp(owner.instanceId, "spriteLast", amount, trigger.abilityId),
    ...advanceInstead(owner.instanceId, amount, trigger.abilityId),
  ];
};

export const squirrelStart: AbilityHandler = ({ owner, trigger, track }) =>
  spreadPositions(track.finishPosition, 7, 1).map((position) =>
    placeCounter(owner, "acorn", position, trigger.abilityId),
  );

export const squirrelShare: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  const position = asNumber(event.data.position);
  if (position === undefined) return [];
  const counter = counterAt(state, "acorn", position);
  if (!counter) return [];
  return [
    move(owner.instanceId, 1, trigger.abilityId),
    {
      type: "REMOVE_COUNTER",
      counterId: counter.id,
      sourceAbilityId: trigger.abilityId,
    },
  ];
};

export const stegosaurusFollow: AbilityHandler = ({
  owner,
  trigger,
  event,
}) => {
  if (asString(event.data.racerId) === owner.instanceId) return [];
  const from = asNumber(event.data.fromPosition);
  const to = asNumber(event.data.toPosition);
  if (from === undefined || to === undefined) return [];
  const delta = to - from;
  if (delta !== 5 && delta !== -5) return [];
  return [move(owner.instanceId, delta, trigger.abilityId)];
};

export const studentTurn: AbilityHandler = ({ owner, trigger, random }) => {
  const d20 = random.rollDie(20);
  const d12 = random.rollDie(12);
  return advanceInstead(
    owner.instanceId,
    Math.abs(d20 - d12),
    trigger.abilityId,
  );
};

export const sultanStart: AbilityHandler = ({ owner, trigger, track }) =>
  spreadPositions(track.finishPosition, 4, 2).map((position) =>
    placeCounter(owner, "sultan_point", position, trigger.abilityId),
  );

export const sultanShare: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  const racerIds = asStringArray(event.data.racerIds);
  const position = asNumber(event.data.position);
  if (position === undefined) return [];
  const counter = counterAt(state, "sultan_point", position);
  if (!counter) return [];
  const effects: AbilityEffect[] = [
    {
      type: "REMOVE_COUNTER",
      counterId: counter.id,
      sourceAbilityId: trigger.abilityId,
    },
  ];
  if (racerIds.includes(owner.instanceId)) {
    effects.push(award(owner.ownerId, 1, trigger.abilityId));
  }
  return effects;
};

export const sultanaStart: AbilityHandler = ({ owner, trigger }) => [
  adjustCounter(owner.ownerId, "sultana_points", 4, trigger.abilityId),
];

export const sultanaTurnEnd: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
}) => {
  if (asNumber(event.data.endPosition)! % 5 !== 0) return [];
  const racer = racerOf(state, asString(event.data.racerId));
  if (!racer) return [];
  const remaining = playerCounter(state, owner.ownerId, "sultana_points");
  if (remaining < 1) return [];
  return [
    award(racer.ownerId, 1, trigger.abilityId),
    adjustCounter(owner.ownerId, "sultana_points", -1, trigger.abilityId),
  ];
};

export const sultanaFinish: AbilityHandler = ({ owner, trigger, state }) => {
  const remaining = playerCounter(state, owner.ownerId, "sultana_points");
  if (remaining < 1) return [];
  return [
    award(owner.ownerId, remaining, trigger.abilityId),
    adjustCounter(owner.ownerId, "sultana_points", -remaining, trigger.abilityId),
  ];
};

export const summonerStart: AbilityHandler = () => [];

export const sumoBattle: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random,
  track,
}) => {
  const other = sharers(state, owner.instanceId, event)[0];
  if (!other) return [];
  const battle = battleStatus(random);
  if (battle.outcome === "win") {
    return [
      warp(
        owner.instanceId,
        nextMarkedSpace(owner.position, track.finishPosition),
        trigger.abilityId,
      ),
    ];
  }
  if (battle.outcome === "lose") {
    return [
      warp(
        other.instanceId,
        nextMarkedSpace(other.position, track.finishPosition),
        trigger.abilityId,
      ),
    ];
  }
  return [];
};

export const superheroTurn: AbilityHandler = ({ owner, trigger, random }) => {
  const amount = Math.max(0, random.rollDie(20) - 6);
  return advanceInstead(owner.instanceId, amount, trigger.abilityId);
};

export const surferStart: AbilityHandler = ({ owner, trigger, track }) =>
  spreadPositions(track.finishPosition, 7, 1).map((position) =>
    placeCounter(owner, "wave", position, trigger.abilityId),
  );

export const surferShare: AbilityHandler = ({ owner, trigger, event, state, track }) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  let position = owner.position;
  while (
    position < track.finishPosition &&
    counterAt(state, "wave", position)
  ) {
    position += 1;
  }
  if (position === owner.position) return [];
  return [warp(owner.instanceId, position, trigger.abilityId)];
};

export const swashbucklerTurn: AbilityHandler = ({
  owner,
  trigger,
  state,
}) => {
  const options = otherActiveRacers(state, owner.instanceId).map(
    (racer) => racer.instanceId,
  );
  if (options.length === 0) return [];
  const chosen = asString(trigger.parameters.targetRacerId);
  if (!chosen || !options.includes(chosen)) {
    return [
      requestChoice(
        owner,
        "Choose a racer to move in front of Swashbuckler.",
        options,
        "targetRacerId",
        trigger.abilityId,
      ),
    ];
  }
  return [
    warp(
      chosen,
      Math.max(0, owner.position + 1),
      trigger.abilityId,
    ),
  ];
};
/** Handler ids for the pages 31-42 fan cards, registered as one group. */
export const CUSTOM_NEXT_HANDLERS = {
  puppeteer_finish: puppeteerFinish,
  queen_turn: queenTurn,
  queen_six: queenSix,
  quetzalcoatl_move: quetzalcoatlMove,
  ra_start: raStart,
  rabbi_turn: rabbiTurn,
  ranger_roll: rangerRoll,
  reaper_turn: reaperTurn,
  rebel_start: rebelStart,
  rebel_finish: rebelFinish,
  rhinoceros_roll: rhinocerosRoll,
  robber_start: robberStart,
  robinhood_start: robinhoodStart,
  robot_start: robotStart,
  robot_turn: robotTurn,
  robot_zombie_start: robotZombieStart,
  robot_zombie_turn: robotZombieTurn,
  roc_turn: rocTurn,
  roc_untouchable: rocUntouchable,
  rogue_turn: rogueTurn,
  rogue_trap: rogueTrap,
  samurai_battle: samuraiBattle,
  sand_worm_battle: sandWormBattle,
  santa_start: santaStart,
  santa_share: santaShare,
  scarecrow_modifier: scarecrowModifier,
  scholar_turn: scholarTurn,
  scientist_share: scientistShare,
  scorpion_watch: scorpionWatch,
  scout_draft: scoutDraft,
  security_guard_block: securityGuardBlock,
  seer_guess: seerGuess,
  seer_check: seerCheck,
  sergeant_not_raced: sergeantNotRaced,
  shade_turn: shadeTurn,
  shaman_turn: shamanTurn,
  shapeshifter_start: shapeshifterStart,
  shapeshifter_turn: shapeshifterTurn,
  shark_turn: sharkTurn,
  shark_share: sharkShare,
  shogun_turn: shogunTurn,
  silverback_turn: silverbackTurn,
  siren_turn: sirenTurn,
  skeleton_turn: skeletonTurn,
  skeleton_share: skeletonShare,
  sloth_turn: slothTurn,
  sloth_share: slothShare,
  snail_turn: snailTurn,
  snail_one: snailOne,
  snake_charmer_track: snakeCharmerTrack,
  snek_halve: snekHalve,
  sniper_turn: sniperTurn,
  sniper_trap: sniperTrap,
  snowman_start: snowmanStart,
  snowman_turn: snowmanTurn,
  snowman_finish: snowmanFinish,
  soldier_start: soldierStart,
  soldier_turn: soldierTurn,
  sorcerer_turn: sorcererTurn,
  sorceress_turn: sorceressTurn,
  spectre_start: spectreStart,
  spectre_share: spectreShare,
  sphinx_share: sphinxShare,
  spider_turn: spiderTurn,
  spirit_turn: spiritTurn,
  sports_fan_modifier: sportsFanModifier,
  sprite_turn: spriteTurn,
  spy_select: spySelect,
  squirrel_start: squirrelStart,
  squirrel_share: squirrelShare,
  stegosaurus_follow: stegosaurusFollow,
  student_turn: studentTurn,
  sultan_start: sultanStart,
  sultan_share: sultanShare,
  sultana_start: sultanaStart,
  sultana_turn_end: sultanaTurnEnd,
  sultana_finish: sultanaFinish,
  summoner_start: summonerStart,
  sumo_battle: sumoBattle,
  superhero_turn: superheroTurn,
  surfer_start: surferStart,
  surfer_share: surferShare,
  swashbuckler_turn: swashbucklerTurn,
  tank_share: tankShare,
  tank_ahead: tankAhead,
  tarantula_turn: tarantulaTurn,
  tarasque_marked: tarasqueMarked,
  tengu_marked: tenguMarked,
  thief_start: thiefStart,
  tiger_start: tigerStart,
  tiger_share: tigerShare,
  titan_turn: titanTurn,
  titan_share: titanShare,
  treant_turn: treantTurn,
  treant_stop: treantStop,
  trebuchet_watch: trebuchetWatch,
  tree_frog_turn: treeFrogTurn,
  trex_start: trexStart,
  trex_turn: trexTurn,
  trex_share: trexShare,
  triceratops_follow: triceratopsFollow,
  troll_share: trollShare,
  turtle_turn_end: turtleTurnEnd,
  tutankhamun_share: tutankhamunShare,
  twinsies_start: twinsiesStart,
  unicorn_turn: unicornTurn,
  valkyrie_share: valkyrieShare,
  vampire_reroll: vampireReroll,
  vampire_share: vampireShare,
  vampiress_turn: vampiressTurn,
  vampiress_share: vampiressShare,
  velociraptor_share: velociraptorShare,
  viceroy_start: viceroyStart,
  viceroy_roll: viceroyRoll,
  viceroy_finish: viceroyFinish,
  viking_battle: vikingBattle,
  vulture_turn: vultureTurn,
  wacky_turn: wackyTurn,
  war_start: warStart,
  war_marked: warMarked,
  warrior_battle: warriorBattle,
  washington_turn: washingtonTurn,
  water_start: waterStart,
  water_move: waterMove,
  weevil_share: weevilShare,
  wendigo_battle: wendigoBattle,
  werewolf_modifier: werewolfModifier,
  wisp_turn: wispTurn,
  wisp_end: wispEnd,
  wisp_finish: wispFinish,
  witch_pass: witchPass,
  wizard_turn: wizardTurn,
  wolf_turn: wolfTurn,
  wraith_turn: wraithTurn,
  wrestler_start: wrestlerStart,
  wrestler_battle: wrestlerBattle,
  yama_share: yamaShare,
  yeti_turn: yetiTurn,
  zartan_marked: zartanMarked,
  zebra_turn: zebraTurn,
  zephyrus_turn: zephyrusTurn,
  zombie_turn: zombieTurn,
  zombie_share: zombieShare,
  zeus_start: zeusStart,
  zeus_trap: zeusTrap,
} as const;
