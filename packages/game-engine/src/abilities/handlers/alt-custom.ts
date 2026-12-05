import type { GameState, RacerState } from "@magical-athlete/shared";
import type { AbilityEffect, AbilityHandler } from "../types";

/**
 * Handlers for the third supplied fan batch. Each handler documents any
 * simplification it makes; the data layer marks cards that need a missing
 * input (hidden information, track colours) as BLOCKED instead of guessing.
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

function setData(
  racerInstanceId: string,
  key: string,
  value: unknown,
  sourceAbilityId: string
): AbilityEffect {
  return {
    type: "SET_TEMPORARY_DATA",
    racerInstanceId,
    key,
    value,
    sourceAbilityId
  };
}

function setMainMove(
  racerInstanceId: string,
  amount: number,
  sourceAbilityId: string
): AbilityEffect {
  return {
    type: "SET_MAIN_MOVE_AMOUNT",
    racerInstanceId,
    amount,
    sourceAbilityId
  };
}

function skipRoll(
  racerInstanceId: string,
  sourceAbilityId: string
): AbilityEffect {
  return { type: "SKIP_ROLL", racerInstanceId, sourceAbilityId };
}

function skipMainMove(
  racerInstanceId: string,
  sourceAbilityId: string
): AbilityEffect {
  return { type: "SKIP_MAIN_MOVE", racerInstanceId, sourceAbilityId };
}

function trip(
  racerInstanceId: string,
  sourceAbilityId: string
): AbilityEffect {
  return { type: "TRIP_RACER", racerInstanceId, sourceAbilityId };
}

function clearTrip(
  racerInstanceId: string,
  sourceAbilityId: string
): AbilityEffect {
  return { type: "CLEAR_TRIP", racerInstanceId, sourceAbilityId };
}

function move(
  racerInstanceId: string,
  amount: number,
  sourceAbilityId: string,
  options: {
    movementType?: "POWER_MOVE" | "PUSH" | "PULL";
    countsForPassing?: boolean;
    triggersOnStop?: boolean;
  } = {}
): AbilityEffect {
  return {
    type: "MOVE_RACER",
    racerInstanceId,
    amount,
    movementType: options.movementType ?? "POWER_MOVE",
    sourceAbilityId,
    countsAsMove: true,
    countsForPassing: options.countsForPassing ?? false,
    triggersOnStop: options.triggersOnStop ?? true
  };
}

function warp(
  racerInstanceId: string,
  toPosition: number,
  sourceAbilityId: string,
  triggersOnStop = false
): AbilityEffect {
  return {
    type: "WARP_RACER",
    racerInstanceId,
    toPosition,
    sourceAbilityId,
    triggersOnStop
  };
}

function requestDecision(
  playerId: string,
  prompt: string,
  options: string[],
  sourceAbilityId: string,
  parameterName = "targetRacerId"
): AbilityEffect {
  return {
    type: "REQUEST_DECISION",
    playerId,
    prompt,
    options,
    sourceAbilityId,
    parameterName,
    valueType: "string"
  };
}

function activeRacers(state: GameState): RacerState[] {
  return (
    state.currentRace?.racers.filter(
      (racer) => !racer.eliminated && !racer.finished
    ) ?? []
  );
}

/** Sign of travel: +1 toward the Finish, -1 for a reversed racer/race. */
function directionOf(state: GameState, racer: RacerState): 1 | -1 {
  if (state.currentRace?.twist?.reversed === true) return -1;
  if (racer.temporaryData.reverseDirection === true) return -1;
  return 1;
}

function countAhead(state: GameState, racer: RacerState): number {
  const direction = directionOf(state, racer);
  return activeRacers(state).filter(
    (other) =>
      other.instanceId !== racer.instanceId &&
      (direction === 1
        ? other.position > racer.position
        : other.position < racer.position)
  ).length;
}

function nearestOther(
  state: GameState,
  racer: RacerState,
  others: RacerState[]
): RacerState | undefined {
  return [...others].sort(
    (first, second) =>
      Math.abs(first.position - racer.position) -
      Math.abs(second.position - racer.position)
  )[0];
}

export const altNoop: AbilityHandler = () => [];

/** Cupid: pair the two chosen racers and keep them within 2 spaces. */
export const altCupidLoveTriangle: AbilityHandler = ({
  owner,
  trigger,
  state,
  track
}) => {
  const others = activeRacers(state).filter(
    (racer) => racer.instanceId !== owner.instanceId
  );
  if (others.length < 2) return [];

  const requested = asString(trigger.parameters.targetRacerId);
  if (!requested) {
    return [
      requestDecision(
        owner.ownerId,
        "Choose one racer for Cupid's love triangle.",
        others.map((racer) => racer.instanceId),
        trigger.abilityId
      )
    ];
  }

  const first = others.find((racer) => racer.instanceId === requested);
  const second = nearestOther(
    state,
    owner,
    others.filter((racer) => racer.instanceId !== requested)
  );
  if (!first || !second) return [];

  const direction = directionOf(state, owner);
  const [leader, trailer] =
    (direction === 1 ? first.position >= second.position : first.position <= second.position)
      ? [first, second]
      : [second, first];
  const destination = Math.max(
    0,
    Math.min(track.finishPosition, trailer.position + direction * 2)
  );

  return [
    warp(leader.instanceId, destination, trigger.abilityId),
    setData(leader.instanceId, "loveTrianglePartner", trailer.instanceId, trigger.abilityId),
    setData(trailer.instanceId, "loveTrianglePartner", leader.instanceId, trigger.abilityId)
  ];
};

export const altCupidClear: AbilityHandler = ({ state, trigger }) => {
  const linked = activeRacers(state).filter(
    (racer) => typeof racer.temporaryData.loveTrianglePartner === "string"
  );
  return linked.flatMap((racer) => [
    setData(racer.instanceId, "loveTrianglePartner", null, trigger.abilityId)
  ]);
};

/** Deep Dive: 3 spaces forward, no stop effects. */
export const altDeepDive: AbilityHandler = ({ owner, trigger }) => [
  setData(owner.instanceId, "ignoreTrackEffects", true, trigger.abilityId),
  setMainMove(owner.instanceId, 3, trigger.abilityId),
  skipRoll(owner.instanceId, trigger.abilityId)
];

export const altDrAculaBite: AbilityHandler = ({
  owner,
  trigger,
  event
}) => {
  const passed = asString(event.data.passedRacerId);
  if (!passed) return [];
  return [
    move(passed, -1, trigger.abilityId, {
      movementType: "PUSH",
      triggersOnStop: false
    }),
    move(owner.instanceId, 1, trigger.abilityId, { triggersOnStop: false })
  ];
};

export const altOozeSticky: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  if (asNumber(event.data.roll) !== 1) return [];
  return activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .map((racer) =>
      warp(racer.instanceId, owner.position, trigger.abilityId)
    );
};

export const altCatbusAllAboard: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  track
}) => {
  const passed = asStringArray(event.data.passedRacerIds).filter(
    (racerId) => racerId !== owner.instanceId
  );
  if (passed.length === 0) return [];

  const requested = asString(trigger.parameters.targetRacerId);
  if (!requested) {
    return [
      requestDecision(
        owner.ownerId,
        "Choose a passed racer for CatBus to carry.",
        passed,
        trigger.abilityId
      )
    ];
  }
  if (!passed.includes(requested)) return [];

  const direction = directionOf(state, owner);
  const dropOff = Math.max(
    0,
    Math.min(track.finishPosition, owner.position + direction * 3)
  );
  return [
    move(owner.instanceId, direction * 3, trigger.abilityId),
    warp(requested, dropOff, trigger.abilityId)
  ];
};

/** Spaceman starts on the Finish and runs toward Start. */
export const altSpacemanMoonwalkSetup: AbilityHandler = ({
  owner,
  trigger,
  track
}) => [
  setData(owner.instanceId, "reverseDirection", true, trigger.abilityId),
  warp(owner.instanceId, track.finishPosition, trigger.abilityId)
];

export const altSpacemanTripPassed: AbilityHandler = ({
  trigger,
  event
}) => {
  const passed = asString(event.data.passedRacerId);
  return passed ? [trip(passed, trigger.abilityId)] : [];
};

/** Bride: swap a trailing racer up to the next racer, then follow. */
export const altBrideBouquet: AbilityHandler = ({
  owner,
  trigger,
  state
}) => {
  const direction = directionOf(state, owner);
  const others = activeRacers(state).filter(
    (racer) => racer.instanceId !== owner.instanceId
  );
  const behind = others.filter((racer) =>
    direction === 1
      ? racer.position < owner.position
      : racer.position > owner.position
  );
  if (behind.length === 0) return [];

  const requested = asString(trigger.parameters.targetRacerId);
  if (!requested) {
    return [
      requestDecision(
        owner.ownerId,
        "Choose a racer behind Bride for the bouquet toss.",
        behind.map((racer) => racer.instanceId),
        trigger.abilityId
      )
    ];
  }
  const target = behind.find((racer) => racer.instanceId === requested);
  if (!target) return [];

  const ahead = others
    .filter((racer) =>
      direction === 1
        ? racer.position > target.position
        : racer.position < target.position
    )
    .sort((first, second) =>
      direction === 1
        ? first.position - second.position
        : second.position - first.position
    )[0];
  if (!ahead) return [];

  const distance = Math.abs(ahead.position - target.position);
  return [
    warp(target.instanceId, ahead.position, trigger.abilityId, true),
    move(owner.instanceId, distance * direction, trigger.abilityId),
    skipMainMove(owner.instanceId, trigger.abilityId)
  ];
};

export const altCaterpillarCocoon: AbilityHandler = ({ owner, trigger }) => {
  if (owner.temporaryData.cocoonBonus === true) {
    return [
      setData(owner.instanceId, "cocoonBonus", false, trigger.abilityId),
      {
        type: "MODIFY_MAIN_MOVE",
        racerInstanceId: owner.instanceId,
        amount: 4,
        sourceAbilityId: trigger.abilityId,
        duration: "TURN"
      }
    ];
  }
  return [
    setData(owner.instanceId, "cocoonBonus", true, trigger.abilityId),
    trip(owner.instanceId, trigger.abilityId),
    skipMainMove(owner.instanceId, trigger.abilityId)
  ];
};

/** Robert marks the leader, then swaps their roll for movement. */
export const altRobertTimeTravelSetup: AbilityHandler = ({
  owner,
  trigger,
  state
}) => {
  const direction = directionOf(state, owner);
  const target = activeRacers(state)
    .filter((racer) => racer.instanceId !== owner.instanceId)
    .sort((first, second) =>
      direction === 1
        ? second.position - first.position
        : first.position - second.position
    )[0];
  if (!target) return [];
  return [
    setData(
      owner.instanceId,
      "timeTravelTarget",
      target.instanceId,
      trigger.abilityId
    )
  ];
};

export const altRobertTimeTravelApply: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  const targetId = asString(owner.temporaryData.timeTravelTarget);
  const roll = asNumber(event.data.roll);
  if (!targetId || roll === undefined) return [];
  const target = state.currentRace?.racers.find(
    (racer) => racer.instanceId === targetId
  );
  if (!target || target.eliminated || target.finished) return [];
  const direction = directionOf(state, owner);
  return [
    setData(owner.instanceId, "timeTravelTarget", null, trigger.abilityId),
    move(target.instanceId, -roll * direction, trigger.abilityId, {
      movementType: "PUSH",
      triggersOnStop: false
    }),
    move(owner.instanceId, roll * direction, trigger.abilityId),
    skipMainMove(owner.instanceId, trigger.abilityId)
  ];
};

export const altScottishFreedom: AbilityHandler = ({
  owner,
  trigger,
  event,
  random
}) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  if (!owner.tripped) return [];
  if (owner.temporaryData.freedomRolled === true) return [];
  const roll = random.rollDie(6);
  const effects: AbilityEffect[] = [
    setData(owner.instanceId, "freedomRolled", true, trigger.abilityId)
  ];
  if (roll % 2 === 0) {
    effects.push(clearTrip(owner.instanceId, trigger.abilityId));
  }
  return effects;
};

export const altScottishFreedomReset: AbilityHandler = ({
  owner,
  trigger
}) => [
  setData(owner.instanceId, "freedomRolled", false, trigger.abilityId)
];

export const altChibiTotoroNeighbourly: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  if (asString(event.data.racerId) !== owner.instanceId) return [];
  const position = asNumber(event.data.position) ?? owner.position;
  const tripped = activeRacers(state).filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      racer.tripped &&
      racer.position === position
  );
  if (tripped.length === 0) return [];
  return [
    ...tripped.map((racer) => clearTrip(racer.instanceId, trigger.abilityId)),
    move(owner.instanceId, 1, trigger.abilityId)
  ];
};

export const altTotoroBusStop: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  const roll = asNumber(event.data.roll);
  const previous = state.currentRace?.previousRoll;
  if (roll === undefined || typeof previous !== "number") return [];
  if (roll !== previous) return [];
  return [move(owner.instanceId, 1, trigger.abilityId, { triggersOnStop: false })];
};

export const altHeyThereScarySetup: AbilityHandler = ({ owner, trigger }) => [
  setData(owner.instanceId, "tripImmune", true, trigger.abilityId)
];

export const altGroomRerolls: AbilityHandler = ({
  owner,
  trigger,
  event,
  state,
  random
}) => {
  const roller = asString(event.data.rollerRacerId) ?? asString(event.data.racerId);
  if (roller !== owner.instanceId) return [];
  const rerolls = countAhead(state, owner);
  const original = asNumber(event.data.roll);
  if (rerolls === 0 || original === undefined) return [];
  let best = original;
  for (let index = 0; index < rerolls; index += 1) {
    best = Math.max(best, random.rollDie(6));
  }
  return best > original
    ? [setMainMove(owner.instanceId, best, trigger.abilityId)]
    : [];
};

export const altZombieLuchadorModifier: AbilityHandler = ({
  owner,
  trigger,
  event,
  state
}) => {
  if (asString(event.data.targetRacerId) !== owner.instanceId) return [];
  const amount = countAhead(state, owner);
  return amount === 0
    ? []
    : [
        {
          type: "MODIFY_MAIN_MOVE",
          racerInstanceId: owner.instanceId,
          amount,
          sourceAbilityId: trigger.abilityId,
          duration: "TURN"
        }
      ];
};

export const altBanditSimonQuickdraw: AbilityHandler = ({
  owner,
  trigger,
  state,
  random
}) => {
  const others = activeRacers(state).filter(
    (racer) => racer.instanceId !== owner.instanceId
  );
  if (others.length === 0) return [];
  const requested = asString(trigger.parameters.targetRacerId);
  if (!requested) {
    return [
      requestDecision(
        owner.ownerId,
        "Choose a racer for Quickdraw.",
        others.map((racer) => racer.instanceId),
        trigger.abilityId
      )
    ];
  }
  const target = others.find((racer) => racer.instanceId === requested);
  if (!target) return [];
  /* The target's number is not persisted; simulate it with a die roll. */
  const called = random.rollDie(6);
  const rolled = random.rollDie(6);
  return called === rolled ? [trip(target.instanceId, trigger.abilityId)] : [];
};

export const altUncleJesterSwitcheroo: AbilityHandler = ({ trigger }) => [
  { type: "ROTATE_RACER_OWNERS", sourceAbilityId: trigger.abilityId }
];

export const altMyMumCursed: AbilityHandler = ({ owner, trigger }) => {
  if (owner.finished || owner.eliminated) return [];
  return [
    {
      type: "PLACE_COUNTER",
      kind: "curse",
      position: owner.position,
      sourceAbilityId: trigger.abilityId,
      ownerId: owner.ownerId
    }
  ];
};

export const altWerewolfFullMoon: AbilityHandler = ({
  owner,
  trigger,
  event
}) => {
  const roll = asNumber(event.data.roll);
  if (roll === undefined) return [];
  return roll % 2 === 1
    ? [setMainMove(owner.instanceId, roll * 2, trigger.abilityId)]
    : [
        setMainMove(owner.instanceId, 0, trigger.abilityId),
        { type: "SET_TRIP_AFTER_MOVE", racerInstanceId: owner.instanceId, sourceAbilityId: trigger.abilityId }
      ];
};

export const altCavemanSetup: AbilityHandler = ({ owner, trigger }) => [
  setData(owner.instanceId, "cavemanDie", 1, trigger.abilityId),
  setData(owner.instanceId, "tripImmune", true, trigger.abilityId)
];

export const altCavemanEvolve: AbilityHandler = ({ owner, trigger }) => {
  const die = asNumber(owner.temporaryData.cavemanDie) ?? 1;
  return [
    setMainMove(owner.instanceId, die, trigger.abilityId),
    skipRoll(owner.instanceId, trigger.abilityId),
    setData(owner.instanceId, "cavemanDie", Math.min(6, die + 1), trigger.abilityId)
  ];
};

export const altGraboidImmovable: AbilityHandler = ({ owner, trigger }) => [
  setData(owner.instanceId, "immovable", true, trigger.abilityId)
];

export const altElephantNeverForget: AbilityHandler = ({
  owner,
  trigger,
  state
}) => {
  const previous = state.currentRace?.previousRoll;
  if (typeof previous !== "number") return [];
  return [
    setMainMove(owner.instanceId, previous, trigger.abilityId),
    skipRoll(owner.instanceId, trigger.abilityId)
  ];
};

export const altTimReaperMark: AbilityHandler = ({
  owner,
  trigger,
  state
}) => {
  const others = activeRacers(state).filter(
    (racer) => racer.instanceId !== owner.instanceId
  );
  if (others.length === 0) return [];
  const requested = asString(trigger.parameters.targetRacerId);
  if (!requested) {
    return [
      requestDecision(
        owner.ownerId,
        "Choose a racer for the Touch of Death.",
        others.map((racer) => racer.instanceId),
        trigger.abilityId
      )
    ];
  }
  if (!others.some((racer) => racer.instanceId === requested)) return [];
  return [
    setData(requested, "timReaperPenalty", 2, trigger.abilityId),
    setData(requested, "timReaperOwner", owner.ownerId, trigger.abilityId)
  ];
};

export const altTimReaperClear: AbilityHandler = ({ state, trigger }) => {
  const marked = activeRacers(state).filter(
    (racer) => asNumber(racer.temporaryData.timReaperPenalty) !== undefined
  );
  return marked.map((racer) =>
    setData(racer.instanceId, "timReaperPenalty", null, trigger.abilityId)
  );
};

export const altTimReaperPenalty: AbilityHandler = ({
  trigger,
  event,
  state
}) => {
  const roller =
    asString(event.data.rollerRacerId) ?? asString(event.data.racerId);
  if (!roller) return [];
  const target = state.currentRace?.racers.find(
    (racer) => racer.instanceId === roller
  );
  if (!target) return [];
  const penalty = asNumber(target.temporaryData.timReaperPenalty);
  const roll = asNumber(event.data.roll);
  if (penalty === undefined || roll === undefined) return [];
  const adjusted = roll - penalty;
  return [
    setData(target.instanceId, "timReaperPenalty", null, trigger.abilityId),
    setMainMove(target.instanceId, adjusted < 0 ? 0 : adjusted, trigger.abilityId),
    ...(adjusted < 0
      ? [
          move(target.instanceId, adjusted, trigger.abilityId, {
            movementType: "PUSH",
            triggersOnStop: false
          })
        ]
      : [])
  ];
};

export const altPrincessModifier: AbilityHandler = ({
  owner,
  trigger,
  event
}) => {
  if (asString(event.data.targetRacerId) !== owner.instanceId) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: owner.instanceId,
      amount: -1,
      sourceAbilityId: trigger.abilityId,
      duration: "PERMANENT"
    }
  ];
};
