import { ABILITY_DEFINITIONS, getSecondCorner } from "@magical-athlete/game-data";
import type { AbilityEffect, AbilityHandler } from "../types";
import type { GameState } from "@magical-athlete/shared";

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

/* ========================================================================= */
/*  Second Wind expansion ability handlers                                   */
/* ========================================================================= */

function findLeadRacer(state: Readonly<GameState>, excludeId?: string): string | undefined {
  const racers = state.currentRace?.racers.filter(
    (r) => !r.eliminated && !r.finished && r.instanceId !== excludeId
  ) ?? [];
  if (racers.length === 0) return undefined;
  const maxPos = Math.max(...racers.map((r) => r.position));
  return racers.find((r) => r.position === maxPos)!.instanceId;
}

function findLastRacer(state: Readonly<GameState>, excludeId?: string): string | undefined {
  const racers = state.currentRace?.racers.filter(
    (r) => !r.eliminated && !r.finished && r.instanceId !== excludeId
  ) ?? [];
  if (racers.length === 0) return undefined;
  const minPos = Math.min(...racers.map((r) => r.position));
  return racers.find((r) => r.position === minPos)!.instanceId;
}

function findNextPlayerInTurnOrder(state: Readonly<GameState>, ownerId: string): string | undefined {
  const race = state.currentRace;
  if (!race) return undefined;
  const idx = race.turnOrder.indexOf(ownerId);
  if (idx < 0) return undefined;
  const nextIdx = (idx + 1) % race.turnOrder.length;
  return race.turnOrder[nextIdx];
}

function countRacersAhead(state: Readonly<GameState>, ownerInstanceId: string): number {
  const race = state.currentRace;
  if (!race) return 0;
  const owner = race.racers.find((r) => r.instanceId === ownerInstanceId);
  if (!owner) return 0;
  return race.racers.filter(
    (r) => !r.eliminated && !r.finished && r.position > owner.position
  ).length;
}

function countRacersWithinOneSpace(state: Readonly<GameState>, ownerInstanceId: string): number {
  const race = state.currentRace;
  if (!race) return 0;
  const owner = race.racers.find((r) => r.instanceId === ownerInstanceId);
  if (!owner) return 0;
  return race.racers.filter(
    (r) => r.instanceId !== ownerInstanceId && !r.eliminated && !r.finished &&
      Math.abs(r.position - owner.position) <= 1
  ).length;
}

function countEliminated(state: Readonly<GameState>): number {
  return state.currentRace?.racers.filter((r) => r.eliminated).length ?? 0;
}

/* Hotel: When a racer stops on my space, they pay me 1 point. If they can't, they trip. */
export const hotel_monopolize: AbilityHandler = ({ owner, trigger, event, state }) => {
  const stoppedId = asString(event.data.racerId);
  if (!stoppedId || stoppedId === owner.instanceId) return [];
  const stoppedRacer = state.currentRace?.racers.find((r) => r.instanceId === stoppedId);
  const stoppedPlayer = stoppedRacer ? state.players.find((p) => p.id === stoppedRacer.ownerId) : undefined;
  if (stoppedPlayer && stoppedPlayer.score > 0) {
    return [
      { type: "REMOVE_POINTS", playerId: stoppedPlayer.id, points: 1, sourceAbilityId: trigger.abilityId },
      { type: "AWARD_POINTS", playerId: owner.ownerId, points: 1, sourceAbilityId: trigger.abilityId }
    ];
  }
  return [{ type: "TRIP_RACER", racerInstanceId: stoppedId, sourceAbilityId: trigger.abilityId }];
};

/* Le Saboteur: When other racers roll a 3, they move backwards instead. */
export const le_saboteur_trois_de_mauvais: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (!roller || roller === owner.instanceId || roll !== 3) return [];
  return [{ type: "SET_MAIN_MOVE_AMOUNT", racerInstanceId: roller, amount: -3, sourceAbilityId: trigger.abilityId }];
};

/* Icarus: +3 to main move. If roll a 6, eliminated. */
export const icarus_flight_risk_modifier: AbilityHandler = ({ owner, trigger }) => {
  if (trigger.ownerRacerId !== owner.instanceId) return [];
  return [{ type: "MODIFY_MAIN_MOVE", racerInstanceId: owner.instanceId, amount: 3, sourceAbilityId: trigger.abilityId, duration: "TURN" }];
};

export const icarus_flight_risk_elim: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (roller !== owner.instanceId || roll !== 6) return [];
  return [{ type: "ELIMINATE_RACER", racerInstanceId: owner.instanceId, sourceAbilityId: trigger.abilityId }];
};

/* Diva: If last at start of turn, swap with lead racer. */
export const diva_guelle_dramatique: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const lastId = findLastRacer(state, owner.instanceId);
  if (lastId !== owner.instanceId) return [];
  const leadId = findLeadRacer(state, owner.instanceId);
  if (!leadId) return [];
  return [{ type: "SWAP_RACERS", firstRacerInstanceId: owner.instanceId, secondRacerInstanceId: leadId, sourceAbilityId: trigger.abilityId }];
};

/* Blunderdog: If last, trip own roll. Else move backwards. */
export const blunderdog_blundertrail: AbilityHandler = ({ owner, trigger, event, state }) => {
  const roller = asString(event.data.rollerRacerId);
  if (roller !== owner.instanceId) return [];
  const lastId = findLastRacer(state, owner.instanceId);
  if (lastId === owner.instanceId) {
    return [{ type: "SKIP_MAIN_MOVE", racerInstanceId: owner.instanceId, sourceAbilityId: trigger.abilityId }];
  }
  const roll = asNumber(event.data.roll);
  if (roll === undefined) return [];
  return [{ type: "SET_MAIN_MOVE_AMOUNT", racerInstanceId: owner.instanceId, amount: -roll, sourceAbilityId: trigger.abilityId }];
};

/* Doppelgangster: 1st place finisher is eliminated instead. I get their power. */
export const doppelgangster_take_a_dive: AbilityHandler = ({ owner, trigger, event, state }) => {
  const finishedId = asString(event.data.racerId);
  const placement = asNumber(event.data.placement);
  if (!finishedId || placement !== 1 || finishedId === owner.instanceId) return [];
  const eliminated = state.currentRace?.racers.find((r) => r.instanceId === finishedId);
  const effects: AbilityEffect[] = [
    { type: "ELIMINATE_RACER", racerInstanceId: finishedId, sourceAbilityId: trigger.abilityId }
  ];
  if (eliminated) {
    effects.push({
      type: "SET_ACTIVE_ABILITIES",
      racerInstanceId: owner.instanceId,
      abilityIds: copiedAbilityIds(eliminated.racerId),
      sourceAbilityId: trigger.abilityId
    });
  }
  return effects;
};

/* Cheetah: Set die to chosen number. Player to right guesses. If correct, don't move. */
export const cheetah_sleight_of_paw: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];

  const chosen = asNumber(trigger.parameters.chosenNumber);
  const guess = asNumber(trigger.parameters.guess);
  const stored = asNumber(owner.temporaryData.cheetahChosenNumber);

  if (guess !== undefined) {
    // Final decision. The action is replayed from the base state, so the chosen
    // number must come from the merged decision parameters (or temporary data
    // when the ability resolves inside a single uninterrupted state).
    const chosenValue = chosen ?? stored;
    const effects: AbilityEffect[] = [
      {
        type: "SET_TEMPORARY_DATA",
        racerInstanceId: owner.instanceId,
        key: "cheetahChosenNumber",
        value: null,
        sourceAbilityId: trigger.abilityId
      }
    ];
    if (chosenValue === undefined) return effects;

    effects.push(
      {
        type: "SET_MAIN_MOVE_AMOUNT",
        racerInstanceId: owner.instanceId,
        amount: chosenValue,
        sourceAbilityId: trigger.abilityId
      },
      {
        type: "SKIP_ROLL",
        racerInstanceId: owner.instanceId,
        sourceAbilityId: trigger.abilityId
      }
    );
    if (guess === chosenValue) {
      effects.push({
        type: "SKIP_MAIN_MOVE",
        racerInstanceId: owner.instanceId,
        sourceAbilityId: trigger.abilityId
      });
    }
    return effects;
  }

  if (chosen !== undefined) {
    // Cheetah picked a number; the player to the right guesses it.
    const effects: AbilityEffect[] = [
      {
        type: "SET_MAIN_MOVE_AMOUNT",
        racerInstanceId: owner.instanceId,
        amount: chosen,
        sourceAbilityId: trigger.abilityId
      },
      {
        type: "SET_TEMPORARY_DATA",
        racerInstanceId: owner.instanceId,
        key: "cheetahChosenNumber",
        value: chosen,
        sourceAbilityId: trigger.abilityId
      },
      {
        type: "SKIP_ROLL",
        racerInstanceId: owner.instanceId,
        sourceAbilityId: trigger.abilityId
      }
    ];
    // "Player to my right" is the next player in turn order; the game does not
    // model a separate seating direction.
    const nextPlayer = findNextPlayerInTurnOrder(state, owner.ownerId);
    if (nextPlayer && nextPlayer !== owner.ownerId) {
      effects.push({
        type: "REQUEST_DECISION",
        playerId: nextPlayer,
        prompt: "Guess Cheetah's die number (1-6).",
        options: ["1", "2", "3", "4", "5", "6"],
        sourceAbilityId: trigger.abilityId,
        continuation: "CHEETAH_GUESS",
        parameterName: "guess",
        valueType: "number"
      });
    }
    return effects;
  }

  // First call: ask Cheetah's owner for the secret number.
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose a number to set your die to (1-6).",
      options: ["1", "2", "3", "4", "5", "6"],
      sourceAbilityId: trigger.abilityId,
      continuation: "CHEETAH_SET_NUMBER",
      parameterName: "chosenNumber",
      valueType: "number"
    }
  ];
};

/* Critic: Make racers ahead reroll (skip their move). */
export const critic_bon_mots: AbilityHandler = ({ owner, trigger, event, state }) => {
  const roller = asString(event.data.rollerRacerId);
  if (!roller || roller === owner.instanceId) return [];
  const rollerRacer = state.currentRace?.racers.find((r) => r.instanceId === roller);
  const ownerRacer = state.currentRace?.racers.find((r) => r.instanceId === owner.instanceId);
  if (!rollerRacer || !ownerRacer || rollerRacer.position <= ownerRacer.position) return [];
  return [{ type: "SKIP_MAIN_MOVE", racerInstanceId: roller, sourceAbilityId: trigger.abilityId }];
};

/* Bite Mark: Roll 1 or 2 -> werewolf mode. In werewolf, eliminate racers passed. */
export const bite_mark_huaaarrghhh_activate: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (roller !== owner.instanceId || (roll !== 1 && roll !== 2)) return [];
  return [{ type: "SET_TEMPORARY_DATA", racerInstanceId: owner.instanceId, key: "werewolfActive", value: true, sourceAbilityId: trigger.abilityId }];
};

export const bite_mark_huaaarrghhh_pass: AbilityHandler = ({ owner, trigger, event }) => {
  if (!owner.temporaryData.werewolfActive) return [];
  const passedId = asString(event.data.passedRacerId);
  const moverId = asString(event.data.racerId);
  if (!passedId || !moverId || moverId !== owner.instanceId) return [];
  return [
    { type: "ELIMINATE_RACER", racerInstanceId: passedId, sourceAbilityId: trigger.abilityId },
    { type: "SET_TEMPORARY_DATA", racerInstanceId: owner.instanceId, key: "werewolfActive", value: false, sourceAbilityId: trigger.abilityId }
  ];
};

/* Stunner: Racers within 1 space roll a 1 for all rolls. */
export const stunner_stop_traffic: AbilityHandler = ({ owner, trigger, state }) => {
  const targetId = asString(trigger.parameters.targetRacerId);
  const target = state.currentRace?.racers.find((r) => r.instanceId === targetId);
  if (!target || target.instanceId === owner.instanceId) return [];
  if (Math.abs(target.position - owner.position) > 1) return [];
  return [{ type: "SET_MAIN_MOVE_AMOUNT", racerInstanceId: target.instanceId, amount: 1, sourceAbilityId: trigger.abilityId, duration: "TURN" }];
};

/* Party Pooper: All sixes rerolled. When rerolled, I move 1. */
export const party_pooper_noise_complaint: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (roll !== 6 || !roller || roller === owner.instanceId) return [];
  return [move(owner.instanceId, 1, trigger.abilityId)];
};

/* Nepo Baby: Start race on first corner (space 15). */
export const nepo_baby_hugely_rich: AbilityHandler = ({ owner, trigger, event }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  return [{ type: "WARP_RACER", racerInstanceId: owner.instanceId, toPosition: 15, sourceAbilityId: trigger.abilityId, triggersOnStop: true }];
};

/* Soulmate: Before race pick opposing racer. When within 5 spaces at start of turn, warp to them. */
export const soulmate_twin_flame_pick: AbilityHandler = ({ owner, trigger, state }) => {
  // Before-race events have no actor; every selected racer resolves its own setup.
  const targetId = asString(trigger.parameters.targetRacerId);
  if (targetId) {
    return [
      {
        type: "SET_TEMPORARY_DATA",
        racerInstanceId: owner.instanceId,
        key: "soulmateTargetRacerId",
        value: targetId,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  const options = state.currentRace?.racers
    .filter((r) => r.instanceId !== owner.instanceId && !r.eliminated && !r.finished)
    .map((r) => r.instanceId) ?? [];
  if (options.length === 0) return [];
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose an opposing racer as your soulmate.",
      options,
      sourceAbilityId: trigger.abilityId,
      continuation: "SOULMATE_PICK",
      parameterName: "targetRacerId",
      valueType: "string"
    }
  ];
};

export const soulmate_twin_flame_warp: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const targetId = asString(owner.temporaryData.soulmateTargetRacerId);
  if (!targetId) return [];
  const target = state.currentRace?.racers.find((r) => r.instanceId === targetId);
  const ownerRacer = state.currentRace?.racers.find((r) => r.instanceId === owner.instanceId);
  if (!target || !ownerRacer) return [];
  if (Math.abs(target.position - ownerRacer.position) <= 5) {
    return [{ type: "WARP_RACER", racerInstanceId: owner.instanceId, toPosition: target.position, sourceAbilityId: trigger.abilityId, triggersOnStop: true }];
  }
  return [];
};

/* Hog Knight: +2 to main move. Hog mount mechanics simplified. */
export const hog_knight_piggyback: AbilityHandler = ({ owner, trigger }) => {
  if (trigger.ownerRacerId !== owner.instanceId) return [];
  return [{ type: "MODIFY_MAIN_MOVE", racerInstanceId: owner.instanceId, amount: 2, sourceAbilityId: trigger.abilityId, duration: "TURN" }];
};

/* Penguin: Trip racers passing me. If roll 3, move twice. */
export const penguin_tummy_time_trip: AbilityHandler = ({ owner, trigger, event }) => {
  const passerId = asString(event.data.racerId);
  if (!passerId || passerId === owner.instanceId) return [];
  return [{ type: "TRIP_RACER", racerInstanceId: passerId, sourceAbilityId: trigger.abilityId }];
};

export const penguin_tummy_time_triple: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (roller !== owner.instanceId || roll !== 3) return [];
  return [{ type: "SET_MAIN_MOVE_AMOUNT", racerInstanceId: owner.instanceId, amount: 6, sourceAbilityId: trigger.abilityId }];
};

/* NULL: Racers ahead get -1 and no powers. */
export const null_racer_void: AbilityHandler = ({ owner, trigger, state }) => {
  const targetId = asString(trigger.parameters.targetRacerId);
  const target = state.currentRace?.racers.find((r) => r.instanceId === targetId);
  const ownerRacer = state.currentRace?.racers.find((r) => r.instanceId === owner.instanceId);
  if (!target || !ownerRacer || target.position <= ownerRacer.position) return [];
  return [{ type: "MODIFY_MAIN_MOVE", racerInstanceId: target.instanceId, amount: -1, sourceAbilityId: trigger.abilityId, duration: "TURN" }];
};

/* Magical Athlete: Roll any result, choose another. */
export const magical_athlete_flexibility: AbilityHandler = ({ owner, trigger, event }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const chosen = asNumber(trigger.parameters.chosenResult);
  if (chosen !== undefined) {
    return [
      {
        type: "SET_MAIN_MOVE_AMOUNT",
        racerInstanceId: owner.instanceId,
        amount: chosen,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose a new die result (1-6) to replace your roll.",
      options: ["1", "2", "3", "4", "5", "6"],
      sourceAbilityId: trigger.abilityId,
      continuation: "MAGICAL_ATHLETE_FLEX",
      parameterName: "chosenResult",
      valueType: "number"
    }
  ];
};

export const magical_athlete_flexibility_apply: AbilityHandler = ({ owner, trigger }) => {
  const chosen = asNumber(trigger.parameters.chosenResult);
  if (chosen === undefined) return [];
  return [{ type: "SET_MAIN_MOVE_AMOUNT", racerInstanceId: owner.instanceId, amount: chosen, sourceAbilityId: trigger.abilityId }];
};

/* Kingtripper: At start of turn, trip the lead racer. */
export const kingtripper_reglide: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const leadId = findLeadRacer(state, owner.instanceId);
  if (!leadId) return [];
  return [{ type: "TRIP_RACER", racerInstanceId: leadId, sourceAbilityId: trigger.abilityId }];
};

/* Kraken: Once per race, warp all others to my space. */
export const kraken_get_over_here: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  if (owner.temporaryData.krakenUsed) return [];
  const effects: AbilityEffect[] = [
    { type: "SET_TEMPORARY_DATA", racerInstanceId: owner.instanceId, key: "krakenUsed", value: true, sourceAbilityId: trigger.abilityId }
  ];
  for (const racer of state.currentRace?.racers ?? []) {
    if (racer.instanceId === owner.instanceId || racer.eliminated || racer.finished) continue;
    effects.push({ type: "WARP_RACER", racerInstanceId: racer.instanceId, toPosition: owner.position, sourceAbilityId: trigger.abilityId, triggersOnStop: true });
  }
  return effects;
};

/* Spoilsport: If all others 5+ spaces ahead, warp all to my space. */
export const spoilsport_crib_foul: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const others = state.currentRace?.racers.filter((r) => r.instanceId !== owner.instanceId && !r.eliminated && !r.finished) ?? [];
  if (others.length === 0) return [];
  const allAhead = others.every((r) => r.position - owner.position >= 5);
  if (!allAhead) return [];
  const effects: AbilityEffect[] = [];
  for (const racer of others) {
    effects.push({ type: "WARP_RACER", racerInstanceId: racer.instanceId, toPosition: owner.position, sourceAbilityId: trigger.abilityId, triggersOnStop: true });
  }
  return effects;
};

/* Switcharoo: Swap control with nearby racer. Simplified: swap positions if within 1 space. */
export const switcharoo_marshal: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const nearby = state.currentRace?.racers.find(
    (r) => r.instanceId !== owner.instanceId && !r.eliminated && !r.finished &&
      Math.abs(r.position - owner.position) <= 1
  );
  if (!nearby) return [];
  return [{ type: "SWAP_RACERS", firstRacerInstanceId: owner.instanceId, secondRacerInstanceId: nearby.instanceId, sourceAbilityId: trigger.abilityId }];
};

/* Stepdad: Racer to my left gets -2. If they finish 1st, I get 3 points. */
export const stepdad_step_up_modifier: AbilityHandler = ({ owner, trigger, state }) => {
  const nextPlayerId = findNextPlayerInTurnOrder(state, owner.ownerId);
  if (!nextPlayerId) return [];
  const nextPlayer = state.players.find((p) => p.id === nextPlayerId);
  if (!nextPlayer) return [];
  const targetRacer = state.currentRace?.racers.find((r) => r.ownerId === nextPlayerId && !r.eliminated && !r.finished);
  if (!targetRacer) return [];
  return [{ type: "MODIFY_MAIN_MOVE", racerInstanceId: targetRacer.instanceId, amount: -2, sourceAbilityId: trigger.abilityId, duration: "TURN" }];
};

export const stepdad_step_up_reward: AbilityHandler = ({ owner, trigger, event, state }) => {
  const finishedId = asString(event.data.racerId);
  const placement = asNumber(event.data.placement);
  if (!finishedId || placement !== 1) return [];
  const finished = state.currentRace?.racers.find((r) => r.instanceId === finishedId);
  if (!finished) return [];
  const nextPlayerId = findNextPlayerInTurnOrder(state, owner.ownerId);
  if (!nextPlayerId || finished.ownerId !== nextPlayerId) return [];
  return [{ type: "AWARD_POINTS", playerId: owner.ownerId, points: 3, sourceAbilityId: trigger.abilityId }];
};

/* Show-Off: Keep rolling, add amounts. If roll <= previous, don't move. */
export const show_off_guess_watch: AbilityHandler = ({ owner, trigger, event, state }) => {
  // Always stop - don't keep rolling (avoids infinite decision loops)
  return [];
};

export const show_off_guess_watch_apply: AbilityHandler = ({ owner, trigger, event }) => {
  const choice = asString(trigger.parameters.choice);
  const prevRoll = asNumber(owner.temporaryData.showOffPreviousRoll);
  const currentRoll = asNumber(event.data.roll);
  if (choice === "stop") {
    return [{ type: "SET_TEMPORARY_DATA", racerInstanceId: owner.instanceId, key: "showOffPreviousRoll", value: null, sourceAbilityId: trigger.abilityId }];
  }
  if (currentRoll === undefined) return [];
  if (prevRoll !== undefined && currentRoll <= prevRoll) {
    return [
      { type: "SKIP_MAIN_MOVE", racerInstanceId: owner.instanceId, sourceAbilityId: trigger.abilityId },
      { type: "SET_TEMPORARY_DATA", racerInstanceId: owner.instanceId, key: "showOffPreviousRoll", value: null, sourceAbilityId: trigger.abilityId }
    ];
  }
  return [{ type: "SET_TEMPORARY_DATA", racerInstanceId: owner.instanceId, key: "showOffPreviousRoll", value: currentRoll, sourceAbilityId: trigger.abilityId }];
};

/* Understudy: Before race, copy opposing racer's card. */
export const understudy_the_method: AbilityHandler = ({ owner, trigger, state }) => {
  // Before-race events have no actor; every selected racer resolves its own setup.
  const targetId = asString(trigger.parameters.targetRacerId);
  if (targetId) {
    const target = state.currentRace?.racers.find((r) => r.instanceId === targetId);
    if (!target) return [];
    return [
      {
        type: "SET_ACTIVE_ABILITIES",
        racerInstanceId: owner.instanceId,
        abilityIds: copiedAbilityIds(target.racerId),
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  const options = state.currentRace?.racers
    .filter((r) => r.instanceId !== owner.instanceId && !r.eliminated && !r.finished)
    .map((r) => r.instanceId) ?? [];
  if (options.length === 0) return [];
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose an opposing racer to copy.",
      options,
      sourceAbilityId: trigger.abilityId,
      continuation: "UNDERSTUDY_PICK",
      parameterName: "targetRacerId",
      valueType: "string"
    }
  ];
};

export const understudy_the_method_apply: AbilityHandler = ({ owner, trigger, state }) => {
  const targetId = asString(trigger.parameters.targetRacerId);
  if (!targetId) return [];
  const target = state.currentRace?.racers.find((r) => r.instanceId === targetId);
  if (!target) return [];
  return [
    { type: "SET_ACTIVE_ABILITIES", racerInstanceId: owner.instanceId, abilityIds: copiedAbilityIds(target.racerId), sourceAbilityId: trigger.abilityId }
  ];
};

/* Overtaker: +1 per racer ahead. */
export const overtaker_skulldiggery: AbilityHandler = ({ owner, trigger, state }) => {
  if (trigger.ownerRacerId !== owner.instanceId) return [];
  const ahead = countRacersAhead(state, owner.instanceId);
  if (ahead === 0) return [];
  return [{ type: "MODIFY_MAIN_MOVE", racerInstanceId: owner.instanceId, amount: ahead, sourceAbilityId: trigger.abilityId, duration: "TURN" }];
};

/* Nemesis: Others roll 2d6 take lowest. If I roll that amount, I move that amount. */
export const nemesis_grudge_match: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (!roller || roller === owner.instanceId || roll === undefined) return [];
  const nemesisRoll = asNumber(owner.temporaryData.nemesisRoll);
  if (nemesisRoll !== undefined && roll === nemesisRoll) {
    return [
      { type: "SET_MAIN_MOVE_AMOUNT", racerInstanceId: owner.instanceId, amount: roll, sourceAbilityId: trigger.abilityId },
      { type: "SET_TEMPORARY_DATA", racerInstanceId: owner.instanceId, key: "nemesisRoll", value: null, sourceAbilityId: trigger.abilityId }
    ];
  }
  return [];
};

/* Streaker: Pass any number of racers -> +1 point. */
export const streaker_exhibit_b: AbilityHandler = ({ owner, trigger, event, state }) => {
  const moverId = asString(event.data.racerId);
  if (moverId !== owner.instanceId) return [];
  const passedIds = asStringArray(event.data.passedRacerIds);
  if (passedIds.length === 0) return [];
  return [{ type: "AWARD_POINTS", playerId: owner.ownerId, points: 1, sourceAbilityId: trigger.abilityId }];
};

/* Speed Demon: +1 per eliminated if eliminated? No - +1 per eliminated. Lead 4+ ahead -> start early. */
export const speed_demon_terminal_velocity_modifier: AbilityHandler = ({ owner, trigger, state }) => {
  if (trigger.ownerRacerId !== owner.instanceId) return [];
  const eliminated = countEliminated(state);
  if (eliminated === 0) return [];
  return [{ type: "MODIFY_MAIN_MOVE", racerInstanceId: owner.instanceId, amount: eliminated, sourceAbilityId: trigger.abilityId, duration: "TURN" }];
};

export const speed_demon_terminal_velocity_extra_turn: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const race = state.currentRace;
  if (!race) return [];
  const leadId = findLeadRacer(state, owner.instanceId);
  if (leadId !== owner.instanceId) return [];
  const ownerRacer = race.racers.find((r) => r.instanceId === owner.instanceId);
  const secondRacer = race.racers.find((r) => r.instanceId !== owner.instanceId && !r.eliminated && !r.finished && r.position === Math.max(...race.racers.filter((r) => r.instanceId !== owner.instanceId && !r.eliminated && !r.finished).map((r) => r.position)));
  if (!ownerRacer || !secondRacer) return [];
  if (ownerRacer.position - secondRacer.position >= 4) {
    return [{ type: "GRANT_EXTRA_TURN", playerId: owner.ownerId, sourceAbilityId: trigger.abilityId }];
  }
  return [];
};

/* Hopfrog: End turn 1 space behind a racer -> extra turn. */
export const hopfrog_doorIng: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const ownerRacer = state.currentRace?.racers.find((r) => r.instanceId === owner.instanceId);
  if (!ownerRacer) return [];
  const ahead = state.currentRace?.racers.find(
    (r) => r.instanceId !== owner.instanceId && !r.eliminated && !r.finished && r.position === ownerRacer.position + 1
  );
  if (!ahead) return [];
  return [{ type: "GRANT_EXTRA_TURN", playerId: owner.ownerId, sourceAbilityId: trigger.abilityId }];
};

/* The Hose: End turn, roll die, move any racer within that many spaces ahead. */
export const the_hose_power_wash: AbilityHandler = ({ owner, trigger, event, state, random }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  // The replay from the base state reproduces this roll, so the target chosen
  // from the earlier prompt is still within range when the action resolves.
  const roll = random.rollDie(6);
  const ahead = state.currentRace?.racers.filter(
    (racer) =>
      racer.instanceId !== owner.instanceId &&
      !racer.eliminated &&
      !racer.finished &&
      racer.position > owner.position &&
      racer.position <= owner.position + roll
  ) ?? [];
  const targetId = asString(trigger.parameters.hoseTarget);
  if (targetId) {
    const target = ahead.find((racer) => racer.instanceId === targetId);
    if (!target) return [];
    return [
      {
        type: "MOVE_RACER",
        racerInstanceId: target.instanceId,
        amount: roll,
        movementType: "POWER_MOVE",
        sourceAbilityId: trigger.abilityId,
        countsAsMove: false,
        countsForPassing: false,
        triggersOnStop: true
      }
    ];
  }
  if (ahead.length === 0) return [];
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: `You rolled ${roll}. Choose a racer within ${roll} spaces ahead to move forward.`,
      options: ahead.map((racer) => racer.instanceId),
      sourceAbilityId: trigger.abilityId,
      continuation: "HOSE_TARGET",
      parameterName: "hoseTarget",
      valueType: "string"
    }
  ];
};

export const the_hose_power_wash_apply: AbilityHandler = ({ owner, trigger, event, state }) => {
  const roll = asNumber(trigger.parameters.hoseRoll);
  if (roll === undefined) return [];
  const ahead = state.currentRace?.racers.filter(
    (r) => r.instanceId !== owner.instanceId && !r.eliminated && !r.finished && r.position > owner.position && r.position <= owner.position + roll
  ) ?? [];
  if (ahead.length === 0) return [];
  const options = ahead.map((r) => r.instanceId);
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: `Choose a racer to move ${roll} spaces forward.`,
      options,
      sourceAbilityId: trigger.abilityId,
      continuation: "HOSE_TARGET"
    }
  ];
};

export const the_hose_power_wash_move: AbilityHandler = ({ owner, trigger }) => {
  const targetId = asString(trigger.parameters.hoseTarget);
  const roll = asNumber(owner.temporaryData.hoseRoll);
  if (!targetId || roll === undefined) return [];
  return [
    { type: "MOVE_RACER", racerInstanceId: targetId, amount: roll, movementType: "POWER_MOVE", sourceAbilityId: trigger.abilityId, countsAsMove: false, countsForPassing: false, triggersOnStop: true },
    { type: "SET_TEMPORARY_DATA", racerInstanceId: owner.instanceId, key: "hoseRoll", value: null, sourceAbilityId: trigger.abilityId }
  ];
};

/* Tail: Warp to space behind next racer ahead. */
export const tail_rear_end: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const ownerRacer = state.currentRace?.racers.find((r) => r.instanceId === owner.instanceId);
  if (!ownerRacer) return [];
  const ahead = state.currentRace?.racers.find(
    (r) => r.instanceId !== owner.instanceId && !r.eliminated && !r.finished && r.position > ownerRacer.position
  );
  if (!ahead) return [];
  const dest = Math.max(0, ahead.position - 1);
  return [{ type: "WARP_RACER", racerInstanceId: owner.instanceId, toPosition: dest, sourceAbilityId: trigger.abilityId, triggersOnStop: true }];
};

/* Mr. Dice Guy: Roll all 6 dice, pick a duplicate. */
export const mr_dice_guy_yes_more: AbilityHandler = ({ owner, trigger, event, random }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  // Roll all six dice. The replay from the base state reproduces the same six
  // faces, so the duplicate set stays stable across the decision.
  const counts = new Map<number, number>();
  for (let index = 0; index < 6; index += 1) {
    const face = random.rollDie(6);
    counts.set(face, (counts.get(face) ?? 0) + 1);
  }
  const duplicates = [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([face]) => face)
    .sort((left, right) => left - right);
  if (duplicates.length === 0) return [];
  const chosen = asNumber(trigger.parameters.chosenNumber);
  if (chosen !== undefined) {
    if (!duplicates.includes(chosen)) return [];
    return [
      {
        type: "SET_MAIN_MOVE_AMOUNT",
        racerInstanceId: owner.instanceId,
        amount: chosen,
        sourceAbilityId: trigger.abilityId
      },
      {
        type: "SKIP_ROLL",
        racerInstanceId: owner.instanceId,
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: `Choose a duplicated die result: ${duplicates.join(", ")}.`,
      options: duplicates.map(String),
      sourceAbilityId: trigger.abilityId,
      continuation: "MR_DICE_GUY_PICK",
      parameterName: "chosenNumber",
      valueType: "number"
    }
  ];
};

export const mr_dice_guy_yes_more_apply: AbilityHandler = ({ owner, trigger }) => {
  const chosen = asNumber(trigger.parameters.chosenNumber);
  if (chosen === undefined) return [];
  return [{ type: "SET_MAIN_MOVE_AMOUNT", racerInstanceId: owner.instanceId, amount: chosen, sourceAbilityId: trigger.abilityId }];
};

/* Mush: Roll 1 or 2, draw a racer card and get its power. */
export const mush_globster_mash: AbilityHandler = ({ owner, trigger, event, state }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (roller !== owner.instanceId || (roll !== 1 && roll !== 2)) return [];
  const targetId = asString(trigger.parameters.targetRacerId);
  if (targetId) {
    const target = state.currentRace?.racers.find((r) => r.instanceId === targetId);
    if (!target) return [];
    return [
      {
        type: "SET_ACTIVE_ABILITIES",
        racerInstanceId: owner.instanceId,
        abilityIds: copiedAbilityIds(target.racerId),
        sourceAbilityId: trigger.abilityId
      }
    ];
  }
  const options = state.currentRace?.racers
    .filter((r) => r.instanceId !== owner.instanceId && !r.eliminated && !r.finished)
    .map((r) => r.instanceId) ?? [];
  if (options.length === 0) return [];
  return [
    {
      type: "REQUEST_DECISION",
      playerId: owner.ownerId,
      prompt: "Choose a racer to copy their power.",
      options,
      sourceAbilityId: trigger.abilityId,
      continuation: "MUSH_PICK",
      parameterName: "targetRacerId",
      valueType: "string"
    }
  ];
};

export const mush_globster_mash_apply: AbilityHandler = ({ owner, trigger, state }) => {
  const targetId = asString(trigger.parameters.targetRacerId);
  if (!targetId) return [];
  const target = state.currentRace?.racers.find((r) => r.instanceId === targetId);
  if (!target) return [];
  return [
    { type: "SET_ACTIVE_ABILITIES", racerInstanceId: owner.instanceId, abilityIds: copiedAbilityIds(target.racerId), sourceAbilityId: trigger.abilityId }
  ];
};

/* Re-Runner: After first race, race as extra racer next race. */
export const re_runner_run_it_back: AbilityHandler = () => []; // Tournament structure, handled elsewhere

/* Gloth: +1 main move. Race end: +3 points if not past second corner. */
export const gloth_glopor_modifier: AbilityHandler = ({ owner, trigger }) => {
  if (trigger.ownerRacerId !== owner.instanceId) return [];
  return [{ type: "MODIFY_MAIN_MOVE", racerInstanceId: owner.instanceId, amount: 1, sourceAbilityId: trigger.abilityId, duration: "TURN" }];
};

export const gloth_glopor_points: AbilityHandler = ({ owner, trigger, event, state }) => {
  const finishedId = asString(event.data.racerId);
  if (!finishedId || finishedId !== owner.instanceId) return [];
  const secondCorner = 15;
  const ownerRacer = state.currentRace?.racers.find((r) => r.instanceId === owner.instanceId);
  if (!ownerRacer || ownerRacer.position >= secondCorner) return [];
  return [{ type: "AWARD_POINTS", playerId: owner.ownerId, points: 3, sourceAbilityId: trigger.abilityId }];
};

/* Mole: If no racers within 1 space, skip roll and move 6. */
export const mole_tunnel_in: AbilityHandler = ({ owner, trigger, event, state }) => {
  if (event.actorRacerId !== owner.instanceId) return [];
  const nearby = countRacersWithinOneSpace(state, owner.instanceId);
  if (nearby > 0) return [];
  return [
    { type: "SKIP_ROLL", racerInstanceId: owner.instanceId, sourceAbilityId: trigger.abilityId },
    { type: "SET_MAIN_MOVE_AMOUNT", racerInstanceId: owner.instanceId, amount: 6, sourceAbilityId: trigger.abilityId }
  ];
};

/* Nemesis check: set the roll that other racers must match */
export const nemesis_grudge_match_track: AbilityHandler = ({ owner, trigger, event }) => {
  const roller = asString(event.data.rollerRacerId);
  const roll = asNumber(event.data.roll);
  if (!roller || roller === owner.instanceId || roll === undefined) return [];
  return [{ type: "SET_TEMPORARY_DATA", racerInstanceId: owner.instanceId, key: "nemesisRoll", value: roll, sourceAbilityId: trigger.abilityId }];
};
