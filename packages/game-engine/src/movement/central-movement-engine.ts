import type { TrackDefinition, TrackSpace } from "@magical-athlete/game-data";
import type {
  GameState,
  MovementEvent,
  Placement,
  PlayerState,
  RaceState,
  RacerState
} from "@magical-athlete/shared";
import { applyTrip } from "../state/trip";
import type {
  MovementContext,
  MovementEngine,
  MovementRequest,
  MovementResult,
  SwapRequest,
  WarpRequest
} from "./types";

const START_POSITION = 0;

export class CentralMovementEngine implements MovementEngine {
  move(
    state: GameState,
    request: MovementRequest,
    context: MovementContext
  ): MovementResult {
    return moveRacer(state, request, context.track);
  }

  warp(
    state: GameState,
    request: WarpRequest,
    context: MovementContext
  ): MovementResult {
    return warpRacer(state, request, context.track);
  }

  swap(
    state: GameState,
    request: SwapRequest,
    context: MovementContext
  ): MovementResult {
    return swapRacers(state, request, context.track);
  }

  getRacer(state: GameState, racerInstanceId: string): RacerState | undefined {
    return state.currentRace?.racers.find(
      (racer) => racer.instanceId === racerInstanceId
    );
  }
}

export function moveRacer(
  state: GameState,
  request: MovementRequest,
  track: TrackDefinition
): MovementResult {
  assertValidTrack(track);
  if (!Number.isInteger(request.amount)) {
    throw new RangeError("Movement amount must be an integer.");
  }

  const race = requireRace(state);
  const racer = requireRacer(race, request.racerInstanceId);
  if (!canMove(racer) || request.amount === 0) {
    return emptyResult(state);
  }

  const from = racer.position;
  // T-04 Conveyor Belt Reversed mirrors the race: travel runs toward space 0
  // and reaching space 0 wins. Some fan racers (Spaceman) reverse only
  // themselves, so direction is resolved per racer.
  const reversed = isReversed(race, racer);
  const direction = reversed ? -1 : 1;
  const startPosition = reversed ? track.finishPosition : START_POSITION;
  const finishPosition = reversed ? START_POSITION : track.finishPosition;
  const remaining = reversed ? from - finishPosition : finishPosition - from;
  const movingForward = request.amount > 0;
  const exactFinishRequired = request.finishRequirement === "EXACT";
  const bounceOffFinish = request.finishRequirement === "BOUNCE";

  if (movingForward && exactFinishRequired && request.amount > remaining) {
    return emptyResult(state);
  }

  let willFinish = movingForward && request.amount >= remaining;
  const minimumPosition = request.minimumPosition ?? startPosition;
  let to = willFinish
    ? finishPosition
    : reversed
      ? Math.max(START_POSITION, from - request.amount)
      : Math.max(minimumPosition, from + request.amount);

  if (bounceOffFinish && movingForward && request.amount > remaining) {
    const overshoot = request.amount - remaining;
    to = reversed
      ? Math.min(track.finishPosition, START_POSITION + overshoot)
      : Math.max(minimumPosition, finishPosition - overshoot);
    willFinish = false;
  }

  if (
    movingForward &&
    request.barrierPosition !== undefined &&
    (reversed
      ? from > request.barrierPosition && to < request.barrierPosition
      : from < request.barrierPosition && to > request.barrierPosition)
  ) {
    to = request.barrierPosition;
    willFinish = false;
  }

  const skippedRacerIds: string[] = [];

  if (movingForward && request.skipOccupiedSpaces && !willFinish) {
    while (reversed ? to > START_POSITION : to < track.finishPosition) {
      const occupants = findRacersSharingPosition(
        race,
        racer.instanceId,
        to
      );
      if (occupants.length === 0) break;
      skippedRacerIds.push(...occupants);
      to += direction;
    }
    if (reversed ? to <= START_POSITION : to >= track.finishPosition) {
      willFinish = true;
      to = finishPosition;
    }
  }

  if (movingForward && request.stopBeforeFinish && willFinish) {
    to = finishPosition - direction;
    willFinish = false;
  }

  if (to === from && !willFinish) {
    return emptyResult(state);
  }

  if (wouldBreakLoveTriangle(race, racer, to)) {
    // Cupid's pair may not end a movement more than 2 spaces apart; the whole
    // movement is lost.
    return emptyResult(state);
  }

  const passedRacerIds =
    request.countsForPassing && movingForward
      ? findPassedRacers(race, racer.instanceId, from, to)
      : [];

  const movement = createMovementEvent(state, race, {
    racerInstanceId: racer.instanceId,
    fromPosition: from,
    toPosition: to,
    movementType: request.movementType,
    countsAsMove: request.countsAsMove,
    countsForPassing: request.countsForPassing,
    triggersOnStop: request.triggersOnStop,
    ...(request.sourceAbilityId === undefined
      ? {}
      : { sourceAbilityId: request.sourceAbilityId }),
    resolutionChainId: request.resolutionChainId
  });

  let updatedRacer: RacerState = { ...racer, position: to };
  let placements = race.placements;
  const finishedRacerIds: string[] = [];

  if (willFinish) {
    const placement = createPlacement(state, race, racer);
    updatedRacer = {
      ...updatedRacer,
      finished: true,
      finishPosition: placement.position
    };
    placements = [...placements, placement];
    finishedRacerIds.push(racer.instanceId);
  }

  const updatedRace = replaceRacer(
    {
      ...race,
      placements,
      movementHistory: [...race.movementHistory, movement]
    },
    updatedRacer
  );

  const nextState = { ...state, currentRace: updatedRace };
  const stoppedRacerIds =
    !willFinish && request.triggersOnStop ? [racer.instanceId] : [];
  const sharedWithRacerIds = willFinish
    ? []
    : findRacersSharingPosition(updatedRace, racer.instanceId, to);

  const withEffects = applyTrackSpaceEffects(
    nextState,
    racer,
    to,
    track,
    request,
    stoppedRacerIds,
    sharedWithRacerIds,
    passedRacerIds,
    finishedRacerIds,
    skippedRacerIds,
    [movement]
  );

  return {
    state: withEffects.state,
    movements: withEffects.movements,
    stoppedRacerIds: withEffects.stoppedRacerIds,
    sharedWithRacerIds: withEffects.sharedWithRacerIds,
    passedRacerIds: withEffects.passedRacerIds,
    finishedRacerIds: withEffects.finishedRacerIds,
    skippedRacerIds: withEffects.skippedRacerIds
  };
}

interface TrackEffectContext {
  state: GameState;
  movements: MovementEvent[];
  stoppedRacerIds: string[];
  sharedWithRacerIds: string[];
  passedRacerIds: string[];
  finishedRacerIds: string[];
  skippedRacerIds: string[];
}

/**
 * Applies STAR / ROCK / ARROW effects when a racer stops on a track space.
 * STAR awards a bronze 1-point chip to the racer's owner.
 * ROCK trips the racer.
 * ARROW chains a separate TRACK_MOVE by the arrow's signed delta.
 */
function applyTrackSpaceEffects(
  state: GameState,
  racer: RacerState,
  position: number,
  track: TrackDefinition,
  request: MovementRequest,
  stoppedRacerIds: string[],
  sharedWithRacerIds: string[],
  passedRacerIds: string[],
  finishedRacerIds: string[],
  skippedRacerIds: string[],
  movements: MovementEvent[]
): TrackEffectContext {
  if (!request.triggersOnStop) {
    return {
      state,
      movements,
      stoppedRacerIds,
      sharedWithRacerIds,
      passedRacerIds,
      finishedRacerIds,
      skippedRacerIds
    };
  }

  const space = track.spaces[position];
  if (!space) {
    return {
      state,
      movements,
      stoppedRacerIds,
      sharedWithRacerIds,
      passedRacerIds,
      finishedRacerIds,
      skippedRacerIds
    };
  }

  let context: TrackEffectContext = {
    state,
    movements,
    stoppedRacerIds,
    sharedWithRacerIds,
    passedRacerIds,
    finishedRacerIds,
    skippedRacerIds
  };

  const reversed = context.state.currentRace
    ? isReversed(context.state.currentRace, racer)
    : false;

  // T-08 The Leaking Pinata: collect a point chip by stopping on its space.
  const pinata = context.state.currentRace?.boardCounters?.find(
    (counter) =>
      counter.kind === "pinata_chip" && counter.position === position
  );
  if (pinata) {
    const racerInState = context.state.currentRace?.racers.find(
      (candidate) => candidate.instanceId === racer.instanceId
    );
    if (racerInState) {
      context.state = awardBronzeChip(context.state, racerInState.ownerId);
      context.state = {
        ...context.state,
        currentRace: {
          ...context.state.currentRace!,
          boardCounters: (
            context.state.currentRace!.boardCounters ?? []
          ).filter((counter) => counter.id !== pinata.id)
        }
      };
    }
  }

  // My Mum's curses: landing on a cursed space pushes the racer back 2 per
  // curse on that space. The push is a single warp, so it cannot chain.
  const curses = (context.state.currentRace?.boardCounters ?? []).filter(
    (counter) => counter.kind === "curse" && counter.position === position
  );
  if (curses.length > 0) {
    const push = curses.length * 2;
    const curseRequest: WarpRequest = {
      racerInstanceId: racer.instanceId,
      toPosition: reversed
        ? Math.min(track.finishPosition, position + push)
        : Math.max(START_POSITION, position - push),
      triggersOnStop: false,
      resolutionChainId: request.resolutionChainId,
      ...(request.sourceAbilityId !== undefined
        ? { sourceAbilityId: request.sourceAbilityId }
        : {})
    };
    const curseResult = warpRacer(context.state, curseRequest, track);
    context.state = curseResult.state;
    context.movements = [...context.movements, ...curseResult.movements];
    context.stoppedRacerIds = [...context.stoppedRacerIds, ...curseResult.stoppedRacerIds];
    context.sharedWithRacerIds = [...context.sharedWithRacerIds, ...curseResult.sharedWithRacerIds];
    context.passedRacerIds = [...context.passedRacerIds, ...curseResult.passedRacerIds];
    context.finishedRacerIds = [...context.finishedRacerIds, ...curseResult.finishedRacerIds];
    context.skippedRacerIds = [...context.skippedRacerIds, ...curseResult.skippedRacerIds];
  }

  if (space.type === "STAR") {
    const racerInState = context.state.currentRace?.racers.find(
      (r) => r.instanceId === racer.instanceId
    );
    if (racerInState) {
      context.state = awardBronzeChip(context.state, racerInState.ownerId);
    }
  } else if (space.type === "ROCK") {
    const racerInState = context.state.currentRace?.racers.find(
      (r) => r.instanceId === racer.instanceId
    );
    if (racerInState) {
      context.state = {
        ...context.state,
        currentRace: {
          ...context.state.currentRace!,
          racers: context.state.currentRace!.racers.map((r) =>
            r.instanceId === racerInState.instanceId ? applyTrip(r) : r
          )
        }
      };
    }
  } else if (space.type === "WHIRL" && typeof space.warpTo === "number") {
    // A whirl warps to its paired end. The destination is itself a whirl, so
    // stop-space effects are not re-applied there; otherwise the pair would
    // bounce forever. The warp does not count as movement or passing.
    const whirlRequest: WarpRequest = {
      racerInstanceId: racer.instanceId,
      toPosition: space.warpTo,
      triggersOnStop: false,
      resolutionChainId: request.resolutionChainId,
      ...(request.sourceAbilityId !== undefined
        ? { sourceAbilityId: request.sourceAbilityId }
        : {})
    };
    const whirlResult = warpRacer(context.state, whirlRequest, track);
    context.state = whirlResult.state;
    context.movements = [...context.movements, ...whirlResult.movements];
    context.stoppedRacerIds = [...context.stoppedRacerIds, ...whirlResult.stoppedRacerIds];
    context.sharedWithRacerIds = [...context.sharedWithRacerIds, ...whirlResult.sharedWithRacerIds];
    context.passedRacerIds = [...context.passedRacerIds, ...whirlResult.passedRacerIds];
    context.finishedRacerIds = [...context.finishedRacerIds, ...whirlResult.finishedRacerIds];
    context.skippedRacerIds = [...context.skippedRacerIds, ...whirlResult.skippedRacerIds];
  } else if (space.type === "ARROW" && typeof space.arrowDelta === "number" && space.arrowDelta !== 0) {
    // A reversed racer (Spaceman) reads printed arrows in the opposite
    // direction, because its forward travel is toward the old Start.
    const arrowAmount = reversed ? -space.arrowDelta : space.arrowDelta;
    const arrowRequest: MovementRequest = {
      racerInstanceId: racer.instanceId,
      amount: arrowAmount,
      movementType: "TRACK_MOVE",
      countsAsMove: false,
      countsForPassing: false,
      triggersOnStop: true,
      resolutionChainId: request.resolutionChainId,
      ...(request.sourceAbilityId !== undefined
        ? { sourceAbilityId: request.sourceAbilityId }
        : {})
    };
    const arrowResult = moveRacer(context.state, arrowRequest, track);
    context.state = arrowResult.state;
    context.movements = [...context.movements, ...arrowResult.movements];
    context.stoppedRacerIds = [...context.stoppedRacerIds, ...arrowResult.stoppedRacerIds];
    context.sharedWithRacerIds = [...context.sharedWithRacerIds, ...arrowResult.sharedWithRacerIds];
    context.passedRacerIds = [...context.passedRacerIds, ...arrowResult.passedRacerIds];
    context.finishedRacerIds = [...context.finishedRacerIds, ...arrowResult.finishedRacerIds];
    context.skippedRacerIds = [...context.skippedRacerIds, ...arrowResult.skippedRacerIds];
  }

  // T-03 Finish Line Infestation: a runner that stops on the two spaces just
  // before the Finish is pushed back 5. When the race is reversed, "just
  // before the Finish" is spaces 1-2 and "back" is toward the old Finish.
  const activeTwists = context.state.currentRace?.twist?.activeCards ?? [];
  // Use the racer's resting position so a chained arrow or whirl is respected.
  const restingRacer = context.state.currentRace?.racers.find(
    (candidate) => candidate.instanceId === racer.instanceId
  );
  const restingPosition = restingRacer?.position ?? position;
  const inInfestedZone =
    !restingRacer?.finished && !restingRacer?.eliminated &&
    (reversed
      ? restingPosition >= START_POSITION + 1 &&
        restingPosition <= START_POSITION + 2
      : restingPosition >= track.finishPosition - 2 &&
        restingPosition < track.finishPosition);
  if (activeTwists.includes("finish_line_infestation") && inInfestedZone) {
    const pushRequest: WarpRequest = {
      racerInstanceId: racer.instanceId,
      toPosition: reversed
        ? Math.min(track.finishPosition, restingPosition + 5)
        : Math.max(0, restingPosition - 5),
      triggersOnStop: false,
      resolutionChainId: request.resolutionChainId,
      ...(request.sourceAbilityId !== undefined
        ? { sourceAbilityId: request.sourceAbilityId }
        : {})
    };
    const pushed = warpRacer(context.state, pushRequest, track);
    context.state = pushed.state;
    context.movements = [...context.movements, ...pushed.movements];
    context.stoppedRacerIds = [...context.stoppedRacerIds, ...pushed.stoppedRacerIds];
    context.sharedWithRacerIds = [...context.sharedWithRacerIds, ...pushed.sharedWithRacerIds];
    context.passedRacerIds = [...context.passedRacerIds, ...pushed.passedRacerIds];
    context.finishedRacerIds = [...context.finishedRacerIds, ...pushed.finishedRacerIds];
    context.skippedRacerIds = [...context.skippedRacerIds, ...pushed.skippedRacerIds];
  }

  return context;
}

function awardBronzeChip(state: GameState, playerId: string): GameState {
  return {
    ...state,
    players: state.players.map((player) =>
      player.id === playerId
        ? { ...player, bronzeChips: player.bronzeChips + 1, score: player.score + 1 }
        : player
    )
  };
}

export function warpRacer(
  state: GameState,
  request: WarpRequest,
  track: TrackDefinition
): MovementResult {
  assertValidTrack(track);
  if (!Number.isInteger(request.toPosition)) {
    throw new RangeError("Warp destination must be an integer.");
  }
  const race = requireRace(state);
  const racer = requireRacer(race, request.racerInstanceId);
  if (!canMove(racer)) {
    return emptyResult(state);
  }

  const from = racer.position;
  const reversed = isReversed(race, racer);
  const to = Math.max(
    request.minimumPosition ?? START_POSITION,
    Math.min(track.finishPosition, request.toPosition)
  );
  if (to === from) {
    return emptyResult(state);
  }

  if (wouldBreakLoveTriangle(race, racer, to)) {
    return emptyResult(state);
  }

  const willFinish = reversed
    ? to <= START_POSITION
    : to >= track.finishPosition;
  const movement = createMovementEvent(state, race, {
    racerInstanceId: racer.instanceId,
    fromPosition: from,
    toPosition: to,
    movementType: "WARP",
    countsAsMove: false,
    countsForPassing: false,
    triggersOnStop: request.triggersOnStop,
    ...(request.sourceAbilityId === undefined
      ? {}
      : { sourceAbilityId: request.sourceAbilityId }),
    resolutionChainId: request.resolutionChainId
  });

  let updatedRacer: RacerState = { ...racer, position: to };
  let placements = race.placements;
  const finishedRacerIds: string[] = [];

  if (willFinish) {
    const placement = createPlacement(state, race, racer);
    updatedRacer = {
      ...updatedRacer,
      finished: true,
      finishPosition: placement.position
    };
    placements = [...placements, placement];
    finishedRacerIds.push(racer.instanceId);
  }

  const updatedRace = replaceRacer(
    {
      ...race,
      placements,
      movementHistory: [...race.movementHistory, movement]
    },
    updatedRacer
  );

  const warpState = { ...state, currentRace: updatedRace };
  const warpStoppedRacerIds =
    !willFinish && request.triggersOnStop ? [racer.instanceId] : [];
  const warpSharedWithRacerIds = willFinish
    ? []
    : findRacersSharingPosition(updatedRace, racer.instanceId, to);

  const warpWithEffects = applyTrackSpaceEffects(
    warpState,
    racer,
    to,
    track,
    {
      racerInstanceId: racer.instanceId,
      amount: to - from,
      movementType: "WARP",
      countsAsMove: false,
      countsForPassing: false,
      triggersOnStop: request.triggersOnStop,
      ...(request.sourceAbilityId !== undefined
        ? { sourceAbilityId: request.sourceAbilityId }
        : {}),
      resolutionChainId: request.resolutionChainId
    },
    warpStoppedRacerIds,
    warpSharedWithRacerIds,
    [],
    finishedRacerIds,
    [],
    [movement]
  );

  return {
    state: warpWithEffects.state,
    movements: warpWithEffects.movements,
    stoppedRacerIds: warpWithEffects.stoppedRacerIds,
    sharedWithRacerIds: warpWithEffects.sharedWithRacerIds,
    passedRacerIds: warpWithEffects.passedRacerIds,
    finishedRacerIds: warpWithEffects.finishedRacerIds,
    skippedRacerIds: warpWithEffects.skippedRacerIds
  };
}

export function swapRacers(
  state: GameState,
  request: SwapRequest,
  track: TrackDefinition
): MovementResult {
  assertValidTrack(track);
  if (request.firstRacerInstanceId === request.secondRacerInstanceId) {
    throw new Error("A racer cannot swap with itself.");
  }

  const race = requireRace(state);
  const first = requireRacer(race, request.firstRacerInstanceId);
  const second = requireRacer(race, request.secondRacerInstanceId);
  if (!canMove(first) || !canMove(second) || first.position === second.position) {
    return emptyResult(state);
  }

  const firstFrom = first.position;
  const secondFrom = second.position;
  const firstMovement = createMovementEvent(state, race, {
    racerInstanceId: first.instanceId,
    fromPosition: firstFrom,
    toPosition: secondFrom,
    movementType: "SWAP",
    countsAsMove: false,
    countsForPassing: false,
    triggersOnStop: true,
    sourceAbilityId: request.sourceAbilityId,
    resolutionChainId: request.resolutionChainId
  });
  const secondMovement = createMovementEvent(state, race, {
    racerInstanceId: second.instanceId,
    fromPosition: secondFrom,
    toPosition: firstFrom,
    movementType: "SWAP",
    countsAsMove: false,
    countsForPassing: false,
    triggersOnStop: true,
    sourceAbilityId: request.sourceAbilityId,
    resolutionChainId: request.resolutionChainId
  }, 1);

  const updatedFirst = { ...first, position: secondFrom };
  const updatedSecond = { ...second, position: firstFrom };
  const raceWithHistory: RaceState = {
    ...race,
    movementHistory: [...race.movementHistory, firstMovement, secondMovement]
  };
  const updatedRace = replaceRacer(
    replaceRacer(raceWithHistory, updatedFirst),
    updatedSecond
  );

  const sharedWithRacerIds = [
    ...findRacersSharingPosition(updatedRace, first.instanceId, secondFrom),
    ...findRacersSharingPosition(updatedRace, second.instanceId, firstFrom)
  ].filter((id, index, all) => all.indexOf(id) === index);

  const swapState = { ...state, currentRace: updatedRace };
  const swapMovements = [firstMovement, secondMovement];
  const swapStoppedRacerIds = [first.instanceId, second.instanceId];

  let swapWithEffects: TrackEffectContext = applyTrackSpaceEffects(
    swapState,
    first,
    secondFrom,
    track,
    {
      racerInstanceId: first.instanceId,
      amount: secondFrom - firstFrom,
      movementType: "SWAP",
      countsAsMove: false,
      countsForPassing: false,
      triggersOnStop: true,
      sourceAbilityId: request.sourceAbilityId,
      resolutionChainId: request.resolutionChainId
    },
    [first.instanceId],
    sharedWithRacerIds,
    [],
    [],
    [],
    swapMovements
  );

  swapWithEffects = applyTrackSpaceEffects(
    swapWithEffects.state,
    second,
    firstFrom,
    track,
    {
      racerInstanceId: second.instanceId,
      amount: firstFrom - secondFrom,
      movementType: "SWAP",
      countsAsMove: false,
      countsForPassing: false,
      triggersOnStop: true,
      sourceAbilityId: request.sourceAbilityId,
      resolutionChainId: request.resolutionChainId
    },
    [...swapWithEffects.stoppedRacerIds, second.instanceId],
    swapWithEffects.sharedWithRacerIds,
    [],
    [],
    [],
    swapWithEffects.movements
  );

  return {
    state: swapWithEffects.state,
    movements: swapWithEffects.movements,
    stoppedRacerIds: swapWithEffects.stoppedRacerIds,
    sharedWithRacerIds: swapWithEffects.sharedWithRacerIds,
    passedRacerIds: swapWithEffects.passedRacerIds,
    finishedRacerIds: swapWithEffects.finishedRacerIds,
    skippedRacerIds: swapWithEffects.skippedRacerIds
  };
}

function requireRace(state: GameState): RaceState {
  if (!state.currentRace) {
    throw new Error("No active race.");
  }
  return state.currentRace;
}

function requireRacer(race: RaceState, racerInstanceId: string): RacerState {
  const racer = race.racers.find(
    (candidate) => candidate.instanceId === racerInstanceId
  );
  if (!racer) {
    throw new Error(`Racer instance not found: ${racerInstanceId}`);
  }
  return racer;
}

function canMove(racer: RacerState): boolean {
  return !racer.eliminated && !racer.finished;
}

/** Race direction can be reversed globally (twist) or for one racer (Spaceman). */
function isReversed(race: RaceState, racer: RacerState): boolean {
  return (
    race.twist?.reversed === true ||
    racer.temporaryData.reverseDirection === true
  );
}

/** Cupid's chosen pair must stay within 2 spaces of each other. */
function wouldBreakLoveTriangle(
  race: RaceState,
  racer: RacerState,
  toPosition: number
): boolean {
  const partnerId = racer.temporaryData.loveTrianglePartner;
  if (typeof partnerId !== "string") return false;
  const partner = race.racers.find(
    (candidate) => candidate.instanceId === partnerId
  );
  if (!partner) return false;
  return Math.abs(toPosition - partner.position) > 2;
}

function assertValidTrack(track: TrackDefinition): void {
  if (
    !Number.isInteger(track.finishPosition) ||
    track.finishPosition < 1 ||
    track.spaces.length <= track.finishPosition
  ) {
    throw new Error(`Track ${track.id} has invalid finish geometry.`);
  }
}

function findPassedRacers(
  race: RaceState,
  movingRacerId: string,
  from: number,
  to: number
): string[] {
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  return race.racers
    .filter(
      (other) =>
        other.instanceId !== movingRacerId &&
        !other.eliminated &&
        !other.finished &&
        low < other.position &&
        high > other.position
    )
    .map((other) => other.instanceId);
}

function findRacersSharingPosition(
  race: RaceState,
  racerInstanceId: string,
  position: number
): string[] {
  return race.racers
    .filter(
      (other) =>
        other.instanceId !== racerInstanceId &&
        !other.eliminated &&
        !other.finished &&
        other.position === position
    )
    .map((other) => other.instanceId);
}

function createPlacement(
  state: GameState,
  race: RaceState,
  racer: RacerState
): Placement {
  const position = race.placements.length + 1;
  return {
    racerInstanceId: racer.instanceId,
    playerId: racer.ownerId,
    position,
    pointsAwarded: state.settings.scoringTable[position - 1] ?? 0
  };
}

function replaceRacer(race: RaceState, updated: RacerState): RaceState {
  return {
    ...race,
    racers: race.racers.map((racer) =>
      racer.instanceId === updated.instanceId ? updated : racer
    )
  };
}

function createMovementEvent(
  state: GameState,
  race: RaceState,
  event: Omit<MovementEvent, "id">,
  offset = 0
): MovementEvent {
  return {
    ...event,
    id: `${state.id}:movement:${state.eventSequence}:${race.movementHistory.length + offset}`
  };
}

function emptyResult(state: GameState): MovementResult {
  return {
    state,
    movements: [],
    stoppedRacerIds: [],
    sharedWithRacerIds: [],
    passedRacerIds: [],
    finishedRacerIds: [],
    skippedRacerIds: []
  };
}
