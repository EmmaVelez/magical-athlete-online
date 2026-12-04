import { ABILITY_DEFINITIONS, getSecondCorner } from "@magical-athlete/game-data";
import type { AbilityEffect, AbilityHandler } from "../types";

/** Ability ids a racer would bring into a race, excluding before-race powers. */
function copiedAbilityIds(racerId: string): string[] {
  return ABILITY_DEFINITIONS.filter(
    (definition) =>
      definition.racerId === racerId && definition.timing !== "before_race"
  ).map((definition) => definition.id);
}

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
  movementType: "MAIN_MOVE" | "POWER_MOVE" | "PULL" | "PUSH" = "POWER_MOVE"
): AbilityEffect {
  return {
    type: "MOVE_RACER",
    racerInstanceId,
    amount,
    movementType,
    sourceAbilityId,
    countsAsMove: true,
    countsForPassing: true,
    triggersOnStop: true
  };
}

export const tripPassingRacer: AbilityHandler = ({ owner, trigger, event }) => {
  const passerId = asString(event.data.racerId);
  const passedRacerId = asString(event.data.passedRacerId);
  if (passedRacerId !== owner.instanceId || !passerId) return [];
  return [
    {
      type: "TRIP_RACER",
      racerInstanceId: passerId,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const movePassedRacerBack: AbilityHandler = ({ owner, trigger, event }) => {
  const passerId = asString(event.data.racerId);
  const passedRacerId = asString(event.data.passedRacerId);
  if (passedRacerId !== owner.instanceId || !passerId) return [];
  return [move(passerId, -2, trigger.abilityId)];
};

export const tripSharingRacer: AbilityHandler = ({ owner, trigger, event }) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  return racerIds
    .filter((racerId) => racerId !== owner.instanceId)
    .map((racerId) => ({
      type: "TRIP_RACER" as const,
      racerInstanceId: racerId,
      sourceAbilityId: trigger.abilityId
    }));
};

export const hugeBabyDisplace: AbilityHandler = ({ owner, trigger, event }) => {
  if (owner.position === 0) return [];
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  return racerIds
    .filter((racerId) => racerId !== owner.instanceId)
    .map((racerId) => ({
      type: "WARP_RACER" as const,
      racerInstanceId: racerId,
      toPosition: owner.position - 1,
      sourceAbilityId: trigger.abilityId,
      triggersOnStop: true
    }));
};

export const mouthChomp: AbilityHandler = ({ owner, trigger, event }) => {
  const stoppedRacerId = asString(event.data.racerId);
  const shared = asStringArray(event.data.sharedWithRacerIds);
  if (stoppedRacerId !== owner.instanceId || shared.length !== 1) return [];
  return [
    {
      type: "ELIMINATE_RACER",
      racerInstanceId: shared[0]!,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const romanticAhLove: AbilityHandler = ({ owner, trigger, event }) => {
  const stoppedRacerId = asString(event.data.racerId);
  const shared = asStringArray(event.data.sharedWithRacerIds);
  if (!stoppedRacerId || stoppedRacerId === owner.instanceId) return [];
  if (shared.length !== 1) return [];
  return [move(owner.instanceId, 2, trigger.abilityId)];
};

export const scoochOnAbility: AbilityHandler = ({ owner, trigger, event }) => {
  const abilityOwnerId = asString(event.data.ownerRacerId);
  if (!abilityOwnerId || abilityOwnerId === owner.instanceId) return [];
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const awardBronzeIfAloneLast: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const racers = state.currentRace?.racers.filter(
    (racer) => !racer.eliminated && !racer.finished
  ) ?? [];
  const aloneInLast = racers.every(
    (racer) =>
      racer.instanceId === owner.instanceId || racer.position > owner.position
  );
  return aloneInLast
    ? [
        {
          type: "AWARD_POINTS",
          playerId: owner.ownerId,
          points: 1,
          sourceAbilityId: trigger.abilityId
        }
      ]
    : [];
};

export const modifySharedMainMove: AbilityHandler = ({ owner, trigger, state }) => {
  const targetId = asString(trigger.parameters.targetRacerId);
  const target = state.currentRace?.racers.find(
    (racer) => racer.instanceId === targetId
  );
  if (!target || target.position !== owner.position) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: target.instanceId,
      amount: 1,
      sourceAbilityId: trigger.abilityId,
      duration: "TURN"
    }
  ];
};

export const modifyOtherMainMove: AbilityHandler = ({ owner, trigger, state }) => {
  const targetId = asString(trigger.parameters.targetRacerId);
  const target = state.currentRace?.racers.find(
    (racer) => racer.instanceId === targetId
  );
  if (!target || target.ownerId === owner.ownerId) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: target.instanceId,
      amount: -1,
      sourceAbilityId: trigger.abilityId,
      duration: "TURN"
    }
  ];
};

export const modifyOwnMainMove: AbilityHandler = ({ owner, trigger }) => {
  const targetId = asString(trigger.parameters.targetRacerId);
  if (targetId !== owner.instanceId) return [];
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

export const modifyPartyMainMove: AbilityHandler = ({ owner, trigger, state }) => {
  const targetId = asString(trigger.parameters.targetRacerId);
  if (targetId !== owner.instanceId) return [];
  const others = state.currentRace?.racers.filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      !racer.eliminated &&
      !racer.finished &&
      racer.position === owner.position
  ).length ?? 0;
  return others > 0
    ? [
        {
          type: "MODIFY_MAIN_MOVE",
          racerInstanceId: owner.instanceId,
          amount: others,
          sourceAbilityId: trigger.abilityId,
          duration: "TURN"
        }
      ]
    : [];
};

export const blimpCornerModifier: AbilityHandler = ({ owner, trigger, event, track }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const secondCorner = getSecondCorner(track);
  if (secondCorner === undefined) return [];
  return [
    {
      type: "MODIFY_MAIN_MOVE",
      racerInstanceId: owner.instanceId,
      amount: owner.position < secondCorner ? 3 : -1,
      sourceAbilityId: trigger.abilityId,
      duration: "TURN"
    }
  ];
};

export const hareSkipIfAloneLead: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const racers = state.currentRace?.racers.filter(
    (racer) =>
      !racer.eliminated && !racer.finished && racer.racerId !== "atlas"
  ) ?? [];
  const aloneInLead = racers.every(
    (racer) =>
      racer.instanceId === owner.instanceId || racer.position < owner.position
  );
  return aloneInLead
    ? [
        {
          type: "SKIP_MAIN_MOVE",
          racerInstanceId: owner.instanceId,
          sourceAbilityId: trigger.abilityId
        }
      ]
    : [];
};

export const cheerleaderRahRah: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const racers = state.currentRace?.racers.filter(
    (racer) => !racer.eliminated && !racer.finished
  ) ?? [];
  if (racers.length === 0) return [];
  const lastPlace = Math.min(...racers.map((racer) => racer.position));
  const lastPlaceIds = racers
    .filter((racer) => racer.position === lastPlace)
    .map((racer) => racer.instanceId);
  return [
    ...lastPlaceIds.map((racerId) => move(racerId, 2, trigger.abilityId)),
    move(owner.instanceId, 1, trigger.abilityId)
  ];
};

export const hypnotistWarp: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const targetId = asString(trigger.parameters.targetRacerId);
  if (targetId) {
    return [
      {
        type: "WARP_RACER",
        racerInstanceId: targetId,
        toPosition: owner.position,
        sourceAbilityId: trigger.abilityId,
        triggersOnStop: true
      }
    ];
  }
  const options = state.currentRace?.racers
    .filter(
      (racer) =>
        racer.instanceId !== owner.instanceId &&
        !racer.eliminated &&
        !racer.finished
    )
    .map((racer) => racer.instanceId) ?? [];
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose a racer to warp to Hypnotist.",
      options,
      sourceAbilityId: trigger.abilityId,
      continuation: "HYPNOTIST_TARGET"
    }
  ];
};

export const partyAnimalMagnetism: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const others = state.currentRace?.racers.filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      !racer.eliminated &&
      !racer.finished
  ) ?? [];
  return others.flatMap((racer) => {
    const direction = Math.sign(owner.position - racer.position);
    return direction === 0
      ? []
      : [move(racer.instanceId, direction, trigger.abilityId, "PULL")];
  });
};

export const hecklerSchadenfreude: AbilityHandler = ({ owner, trigger, event }) => {
  const racerId = asString(event.data.racerId);
  const start = asNumber(event.data.startPosition);
  const end = asNumber(event.data.endPosition);
  if (!racerId || start === undefined || end === undefined) return [];
  return Math.abs(end - start) <= 1
    ? [move(owner.instanceId, 2, trigger.abilityId)]
    : [];
};

export const moveTwoOnOtherSix: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (roll !== 6 || !roller || roller === owner.instanceId) return [];
  return [move(owner.instanceId, 2, trigger.abilityId)];
};

export const inchwormWriggle: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (roll !== 1 || !roller || roller === owner.instanceId) return [];
  return [
    {
      type: "SKIP_MAIN_MOVE",
      racerInstanceId: roller,
      sourceAbilityId: trigger.abilityId
    },
    move(owner.instanceId, 1, trigger.abilityId)
  ];
};

export const skipperSaltyDog: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (roll !== 1 || !roller || roller === owner.instanceId) return [];
  return [
    {
      type: "SET_NEXT_PLAYER",
      playerId: owner.ownerId,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const sisyphusKeepRollin: AbilityHandler = ({ owner, trigger, event, state }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (roll !== 6 || roller !== owner.instanceId) return [];
  const effects: AbilityEffect[] = [
    {
      type: "WARP_RACER",
      racerInstanceId: owner.instanceId,
      toPosition: 0,
      sourceAbilityId: trigger.abilityId,
      triggersOnStop: true
    }
  ];
  const player = state.players.find((candidate) => candidate.id === owner.ownerId);
  if (player && player.score > 0) {
    effects.push({
      type: "REMOVE_POINTS",
      playerId: owner.ownerId,
      points: 1,
      sourceAbilityId: trigger.abilityId
    });
  }
  return effects;
};

export const alchemistTransmute: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (roller !== owner.instanceId || (roll !== 1 && roll !== 2)) return [];
  return [
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount: 4,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const rocketScientistKablooey: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (roller !== owner.instanceId || roll === undefined) return [];
  return [
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount: roll * 2,
      sourceAbilityId: trigger.abilityId
    },
    {
      type: "SET_TRIP_AFTER_MOVE",
      racerInstanceId: owner.instanceId,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const legsJog: AbilityHandler = ({ owner, trigger, event }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  return [
    {
      type: "SET_MAIN_MOVE_AMOUNT",
      racerInstanceId: owner.instanceId,
      amount: 5,
      sourceAbilityId: trigger.abilityId
    },
    {
      type: "SKIP_ROLL",
      racerInstanceId: owner.instanceId,
      sourceAbilityId: trigger.abilityId
    }
  ];
};

export const flipFlopSwap: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const targetId = asString(trigger.parameters.targetRacerId);
  if (targetId) {
    return [
      {
        type: "SWAP_RACERS",
        firstRacerInstanceId: owner.instanceId,
        secondRacerInstanceId: targetId,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  const options = state.currentRace?.racers
    .filter(
      (racer) =>
        racer.instanceId !== owner.instanceId &&
        !racer.eliminated &&
        !racer.finished
    )
    .map((racer) => racer.instanceId) ?? [];
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose a racer to swap spaces with.",
      options,
      sourceAbilityId: trigger.abilityId,
      continuation: "FLIP_FLOP_TARGET"
    }
  ];
};

export const thirdWheelWarp: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const targetPosition = asNumber(trigger.parameters.targetPosition);
  if (targetPosition !== undefined) {
    return [
      {
        type: "WARP_RACER",
        racerInstanceId: owner.instanceId,
        toPosition: targetPosition,
        sourceAbilityId: trigger.abilityId,
        triggersOnStop: true
      }
    ];
  }

  const counts = new Map<number, number>();
  for (const racer of state.currentRace?.racers ?? []) {
    if (racer.eliminated || racer.finished) continue;
    counts.set(racer.position, (counts.get(racer.position) ?? 0) + 1);
  }
  const options = [...counts.entries()]
    .filter(([, count]) => count === 2)
    .map(([position]) => String(position));
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose a space with exactly two racers.",
      options,
      sourceAbilityId: trigger.abilityId,
      continuation: "THIRD_WHEEL_TARGET"
    }
  ];
};

export const suckerfishFollow: AbilityHandler = ({ owner, trigger, event }) => {
  const mover = asString(event.data.racerId);
  const from = asNumber(event.data.fromPosition);
  const to = asNumber(event.data.toPosition);
  if (!mover || mover === owner.instanceId || from === undefined || to === undefined) {
    return [];
  }
  if (owner.position !== from) return [];
  return [move(owner.instanceId, to - from, trigger.abilityId)];
};

export const duelSharingRacer: AbilityHandler = ({ owner, trigger, event, random }) => {
  const racerIds = asStringArray(event.data.racerIds);
  if (!racerIds.includes(owner.instanceId)) return [];
  const opponents = racerIds.filter((racerId) => racerId !== owner.instanceId);
  if (opponents.length === 0) return [];
  const targetId =
    asString(trigger.parameters.targetRacerId) ?? opponents[0]!;
  const duelistsRoll = random.rollDie(6);
  const opponentRoll = random.rollDie(6);
  const winner =
    duelistsRoll >= opponentRoll ? owner.instanceId : targetId;
  return [move(winner, 2, trigger.abilityId)];
};

export const dicemongerMoveOnReroll: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  if (!roller || roller === owner.instanceId) return [];
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

export const sticklerExactFinish: AbilityHandler = () => [];

export const leaptoadJumpfrog: AbilityHandler = () => [];

export const magicianReroll: AbilityHandler = () => [];

export const copyLeadAbility: AbilityHandler = ({ owner, trigger, state }) => {
  const chosen = asString(trigger.parameters.targetRacerId);
  if (chosen) {
    return [
      {
        type: "SET_TEMPORARY_DATA",
        racerInstanceId: owner.instanceId,
        key: "copycatLeaderInstanceId",
        value: chosen,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }

  const candidates = state.currentRace?.racers.filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      racer.racerId !== "atlas" &&
      !racer.eliminated &&
      !racer.finished
  ) ?? [];
  if (candidates.length === 0) return [];
  const leadPosition = Math.max(...candidates.map((racer) => racer.position));
  const leaders = candidates.filter(
    (racer) => racer.position === leadPosition
  );
  if (leaders.length <= 1) return [];

  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose which tied leader the Copycat copies.",
      options: leaders.map((racer) => racer.instanceId),
      sourceAbilityId: trigger.abilityId,
      continuation: "COPYCAT_LEADER"
    }
  ];
};

export const geniusPredict: AbilityHandler = ({ owner, trigger }) => {
  const prediction = asNumber(trigger.parameters.prediction);
  if (prediction !== undefined && prediction >= 1 && prediction <= 6) {
    return [
      {
        type: "SET_TEMPORARY_DATA",
        racerInstanceId: owner.instanceId,
        key: "geniusPrediction",
        value: prediction,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Predict what number you will roll for your main move.",
      options: ["1", "2", "3", "4", "5", "6"],
      sourceAbilityId: trigger.abilityId,
      continuation: "GENIUS_PREDICTION"
    }
  ];
};

export const geniusCheck: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  const prediction = asNumber(owner.temporaryData.geniusPrediction);
  if (prediction === undefined) return [];

  const clear: AbilityEffect = {
    type: "SET_TEMPORARY_DATA",
    racerInstanceId: owner.instanceId,
    key: "geniusPrediction",
    value: null,
    sourceAbilityId: trigger.abilityId
  };

  if (roller !== owner.instanceId || roll !== prediction) {
    return [clear];
  }

  return [
    {
      type: "GRANT_EXTRA_TURN",
      playerId: owner.ownerId,
      sourceAbilityId: trigger.abilityId
    },
    clear
  ];
};

export const eggScramble: AbilityHandler = ({ owner, trigger, state }) => {
  const chosen =
    asString(trigger.parameters.chosenRacerId) ??
    asString(trigger.parameters.targetRacerId);
  if (chosen) {
    return [
      {
        type: "SET_ACTIVE_ABILITIES",
        racerInstanceId: owner.instanceId,
        abilityIds: copiedAbilityIds(chosen),
        sourceAbilityId: trigger.abilityId
      },
      {
        type: "SET_TEMPORARY_DATA",
        racerInstanceId: owner.instanceId,
        key: "eggChosenRacerId",
        value: chosen,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }

  const choices = asStringArray(trigger.parameters.options);
  const options =
    choices.length > 0
      ? choices
      : state.currentRace?.racers.map((racer) => racer.instanceId) ?? [];
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose one of the three racers the Egg drew.",
      options,
      sourceAbilityId: trigger.abilityId,
      continuation: "EGG_SCRAMBLE"
    }
  ];
};

export const twinDoubleDip: AbilityHandler = ({ owner, trigger, state }) => {
  const chosen =
    asString(trigger.parameters.chosenRacerId) ??
    asString(trigger.parameters.targetRacerId);
  if (chosen) {
    return [
      {
        type: "SET_ACTIVE_ABILITIES",
        racerInstanceId: owner.instanceId,
        abilityIds: copiedAbilityIds(chosen),
        sourceAbilityId: trigger.abilityId
      },
      {
        type: "SET_TEMPORARY_DATA",
        racerInstanceId: owner.instanceId,
        key: "twinChosenRacerId",
        value: chosen,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }

  const choices =
    asStringArray(trigger.parameters.options).length > 0
      ? asStringArray(trigger.parameters.options)
      : asStringArray(trigger.parameters.previousWinnerRacerIds);
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose a previous race winner whose powers the Twin copies.",
      options: choices,
      sourceAbilityId: trigger.abilityId,
      continuation: "TWIN_DOUBLE_DIP"
    }
  ];
};

export const mastermindPredict: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  if ((state.currentRace?.turnsTakenByPlayerId?.[owner.ownerId] ?? 0) > 0) {
    return [];
  }
  if (owner.temporaryData.mastermindPrediction) return [];

  const prediction =
    asString(trigger.parameters.prediction) ??
    asString(trigger.parameters.targetRacerId);
  if (prediction) {
    return [
      {
        type: "SET_TEMPORARY_DATA",
        racerInstanceId: owner.instanceId,
        key: "mastermindPrediction",
        value: prediction,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }

  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Predict which racer will win this race.",
      options:
        state.currentRace?.racers.map((racer) => racer.instanceId) ?? [],
      sourceAbilityId: trigger.abilityId,
      continuation: "MASTERMIND_PREDICTION"
    }
  ];
};

export const mastermindCheck: AbilityHandler = ({ owner, trigger, event, state }) => {
  const finishedId = asString(event.data.racerId);
  const prediction = asString(owner.temporaryData.mastermindPrediction);
  if (!finishedId || finishedId !== prediction) return [];
  if (state.currentRace?.placements[0]?.racerInstanceId !== finishedId) return [];

  return [
    {
      type: "END_RACE",
      sourceAbilityId: trigger.abilityId,
      winnerRacerInstanceId: finishedId,
      secondRacerInstanceId: owner.instanceId
    }
  ];
};
