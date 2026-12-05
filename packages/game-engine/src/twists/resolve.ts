import type {
  GameState,
  MovementEvent,
  Placement,
  RaceState,
  RacerState,
  TwistState
} from "@magical-athlete/shared";
import {
  CUSTOM_RACER_IDS,
  RACER_IDS,
  SECOND_WIND_RACER_IDS,
  TRACKS,
  TWIST_CARDS,
  TWIST_DECK,
  getSecondCorner,
  type TrackDefinition,
  type TwistCardId
} from "@magical-athlete/game-data";
import type { MovementEngine } from "../movement/types";
import type { RandomSource } from "../rng/random";
import { rollDieForGame } from "../dice/game-random";
import { eliminateRacer } from "../state/elimination";

export interface TwistContext {
  movementEngine: MovementEngine;
  random: RandomSource;
}

/** The user-confirmed first corner on Twisty Twirl (space 12). */
const DEFAULT_FIRST_CORNER = 12;

/**
 * Draws the race's single twist if a movement just crossed the track's twist
 * boundary. The twist resolves after the triggering move has fully finished.
 */
export function maybeTriggerTwist(
  state: GameState,
  track: TrackDefinition,
  movements: readonly MovementEvent[],
  context: TwistContext
): GameState {
  const race = state.currentRace;
  if (!race || state.phase !== "RACING") return state;
  if (track.twistBoundary === undefined) return state;
  if (race.twist?.drawn === true) return state;

  const boundary = track.twistBoundary;
  // Normally the twist sits between 13 and 14 and racers cross upward; if the
  // race has already been reversed (only possible after a draw) the crossing
  // would run downward, so this is defensive rather than a second draw.
  const reversed = race.twist?.reversed === true;
  const crossing = movements.find((movement) =>
    reversed
      ? movement.toPosition < movement.fromPosition &&
        movement.fromPosition >= boundary + 1 &&
        movement.toPosition < boundary + 1
      : movement.toPosition > movement.fromPosition &&
        movement.fromPosition <= boundary &&
        movement.toPosition > boundary
  );
  if (!crossing) return state;

  // A pre-seeded deck is preserved (useful for persistence and tests);
  // otherwise the 13-card deck is shuffled for this race.
  const deck =
    race.twist && race.twist.deck.length > 0
      ? [...race.twist.deck]
      : shuffleCards(TWIST_DECK, context.random);
  let next: GameState = {
    ...state,
    currentRace: {
      ...race,
      twist: {
        ...race.twist,
        drawn: true,
        deck,
        activeCards: race.twist?.activeCards ?? []
      }
    }
  };
  next = logEffect(next, "TWIST_DRAWN", {}, crossing.racerInstanceId);
  return drawAndApply(next, crossing.racerInstanceId, context, track, 1);
}

/**
 * Resolves end-of-turn twist effects:
 * - T-01: the Devourer moves a d6 and eliminates runners it passes.
 * - T-05: Chaos Wand rolls a die and queues that many skipped turns.
 */
export function resolveTurnEndTwist(
  state: GameState,
  random: RandomSource,
  activeTrack?: TrackDefinition
): GameState {
  const race = state.currentRace;
  const twist = race?.twist;
  if (!race || !twist) return state;
  const track = activeTrack ?? TRACKS[race.trackId];
  if (!track) return state;

  let next = state;

  if (typeof twist.devourerPosition === "number") {
    const rolled = rollDieForGame(next, random);
    next = rolled.state;
    const reversed = twist.reversed === true;
    const from = twist.devourerPosition;
    const to = reversed
      ? Math.max(0, from - rolled.roll.result)
      : Math.min(track.finishPosition, from + rolled.roll.result);
    const victims = next.currentRace!.racers.filter((racer) => {
      if (racer.finished || racer.eliminated) return false;
      return reversed
        ? racer.position < from && racer.position >= to
        : racer.position > from && racer.position <= to;
    });
    next = {
      ...next,
      currentRace: {
        ...next.currentRace!,
        twist: { ...next.currentRace!.twist!, devourerPosition: to }
      }
    };
    for (const victim of victims) {
      next = eliminateByTwist(
        next,
        victim.instanceId,
        "bio_hazard_containment_breach"
      );
    }
  }

  if (next.currentRace?.twist?.chaosWand === true) {
    const rolled = rollDieForGame(next, random);
    next = rolled.state;
    next = {
      ...next,
      currentRace: {
        ...next.currentRace!,
        twist: {
          ...next.currentRace!.twist!,
          skippedTurns:
            (next.currentRace!.twist!.skippedTurns ?? 0) + rolled.roll.result
        }
      }
    };
  }

  return next;
}

function drawAndApply(
  state: GameState,
  triggerRacerId: string,
  context: TwistContext,
  track: TrackDefinition,
  count: number
): GameState {
  let next = state;

  for (let drawn = 0; drawn < count; drawn += 1) {
    const race = next.currentRace;
    if (!race?.twist) break;
    const deck = [...race.twist.deck];
    const card = deck.shift() as TwistCardId | undefined;
    if (!card) break;

    next = {
      ...next,
      currentRace: {
        ...race,
        twist: {
          ...race.twist,
          deck,
          activeCards: [...race.twist.activeCards, card]
        }
      }
    };
    next = logEffect(
      next,
      "TWIST_CARD_APPLIED",
      { card, name: TWIST_CARDS[card].name, text: TWIST_CARDS[card].text },
      triggerRacerId
    );
    next = applyTwistCard(next, card, triggerRacerId, context, track);
  }

  return next;
}

function applyTwistCard(
  state: GameState,
  card: TwistCardId,
  triggerRacerId: string,
  context: TwistContext,
  track: TrackDefinition
): GameState {
  switch (card) {
    case "bio_hazard_containment_breach":
      return withTwist(state, (twist) => ({
        ...twist,
        // "Start" is the old Start unless the race has already been reversed.
        devourerPosition: twist.reversed === true ? track.finishPosition : 0
      }));
    case "the_fans_demand_chaos":
      return drawAndApply(state, triggerRacerId, context, track, 2);
    case "finish_line_infestation":
      // Evaluated by the movement engine from `activeCards`.
      return state;
    case "conveyor_belt_reversed":
      return reverseRace(state, track);
    case "chaos_wand_for_all":
      return withTwist(state, (twist) => ({
        ...twist,
        chaosWand: true,
        skippedTurns: twist.skippedTurns ?? 0
      }));
    case "mirror_world_confirmed":
      return mirrorWorld(state, track);
    case "scrying_pool_hazard":
      return withTwist(state, (twist) => ({
        ...twist,
        scryingPool: true
      }));
    case "the_leaking_pinata":
      return placePinata(state, track);
    case "cease_of_randomness":
      return fixRandomness(state, context.random);
    case "time_imp_trample":
      return timeImpTrample(state, triggerRacerId);
    case "feast_on_the_ground":
      return feastOnTheGround(state, track, context, triggerRacerId);
    case "season_finale_showdown":
      return seasonFinaleShowdown(state, track, context);
    case "the_swap_meet":
      return swapMeet(state, context.random);
    default:
      return state;
  }
}

function withTwist(
  state: GameState,
  update: (twist: TwistState) => TwistState
): GameState {
  const race = state.currentRace;
  if (!race?.twist) return state;
  return {
    ...state,
    currentRace: { ...race, twist: update(race.twist) }
  };
}

function reverseRace(state: GameState, track: TrackDefinition): GameState {
  const race = state.currentRace!;
  const racers = race.racers.map((racer) =>
    racer.finished || racer.eliminated
      ? racer
      : { ...racer, position: track.finishPosition - racer.position }
  );
  return withTwist(
    { ...state, currentRace: { ...race, racers } },
    (twist) => ({ ...twist, reversed: !twist.reversed })
  );
}

function mirrorWorld(state: GameState, track: TrackDefinition): GameState {
  const race = state.currentRace!;
  // "The space after Start" follows the current direction of travel.
  const startPosition =
    race.twist?.reversed === true ? track.finishPosition : 0;
  const afterStart =
    race.twist?.reversed === true
      ? Math.max(0, startPosition - 1)
      : startPosition + 1;
  const racers = race.racers.map((racer) => {
    if (racer.finished || racer.eliminated) return racer;
    // Spaceman's Start is the old Finish, so his "space after Start" mirrors.
    const position =
      racer.temporaryData.reverseDirection === true
        ? Math.max(0, track.finishPosition - 1)
        : afterStart;
    return { ...racer, position };
  });
  return withTwist(
    { ...state, currentRace: { ...race, racers } },
    (twist) => ({
      ...twist,
      mainMoveBonus: (twist.mainMoveBonus ?? 0) + 3
    })
  );
}

function placePinata(state: GameState, track: TrackDefinition): GameState {
  const race = state.currentRace!;
  const occupied = new Set(
    race.racers
      .filter((racer) => !racer.eliminated && !racer.finished)
      .map((racer) => racer.position)
  );
  const counters = [...(race.boardCounters ?? [])];
  const existing = new Set(
    counters
      .filter((counter) => counter.kind === "pinata_chip")
      .map((counter) => counter.position)
  );
  const firstCorner = track.firstCorner ?? DEFAULT_FIRST_CORNER;
  const reversed = race.twist?.reversed === true;
  const step = reversed ? -1 : 1;
  const limit = reversed ? 0 : track.finishPosition;

  for (
    let position = firstCorner + step;
    position !== limit;
    position += step
  ) {
    if (occupied.has(position) || existing.has(position)) continue;
    counters.push({
      id: `${state.id}:pinata:${position}`,
      kind: "pinata_chip",
      position
    });
  }

  return withTwist(
    { ...state, currentRace: { ...race, boardCounters: counters } },
    (twist) => ({ ...twist, pinata: true })
  );
}

function fixRandomness(state: GameState, random: RandomSource): GameState {
  let next = state;
  const fixedRolls: Record<string, number> = {};

  for (const player of state.players) {
    const rolled = rollDieForGame(next, random);
    next = rolled.state;
    fixedRolls[player.id] = rolled.roll.result;
  }

  return withTwist(next, (twist) => ({ ...twist, fixedRolls }));
}

function timeImpTrample(state: GameState, triggerRacerId: string): GameState {
  const race = state.currentRace!;
  const racer = race.racers.find(
    (candidate) => candidate.instanceId === triggerRacerId
  );
  if (!racer || racer.finished || racer.eliminated) return state;

  const joiners = [
    ...(race.twist?.nextRaceJoiners ?? []),
    {
      ownerId: racer.ownerId,
      racerId: racer.racerId,
      position: racer.position
    }
  ];

  const eliminated = eliminateByTwist(
    state,
    triggerRacerId,
    "time_imp_trample"
  );
  return withTwist(eliminated, (twist) => ({
    ...twist,
    nextRaceJoiners: joiners
  }));
}

/**
 * Eliminates one runner for a twist card, keeping `eliminationOrder` and the
 * effect log in sync with ability-driven eliminations.
 */
export function eliminateByTwist(
  state: GameState,
  racerInstanceId: string,
  sourceCard: TwistCardId | string
): GameState {
  const race = state.currentRace;
  const racer = race?.racers.find(
    (candidate) => candidate.instanceId === racerInstanceId
  );
  if (!race || !racer || racer.eliminated) return state;

  const eliminated = eliminateRacer(racer);
  let next: GameState = {
    ...state,
    currentRace: {
      ...race,
      racers: race.racers.map((candidate) =>
        candidate.instanceId === racerInstanceId ? eliminated : candidate
      ),
      eliminationOrder: [...(race.eliminationOrder ?? []), racerInstanceId]
    }
  };
  next = logEffect(
    next,
    "RACER_ELIMINATED",
    { racerId: racerInstanceId, twistCard: sourceCard },
    racerInstanceId
  );
  return next;
}

function feastOnTheGround(
  state: GameState,
  track: TrackDefinition,
  context: TwistContext,
  triggerRacerId: string
): GameState {
  const race = state.currentRace!;
  const candidates = race.racers.filter(
    (racer) => !racer.eliminated && !racer.finished
  );
  if (candidates.length === 0) return state;

  const reversed = race.twist?.reversed === true;
  const trailing = reversed
    ? Math.max(...candidates.map((racer) => racer.position))
    : Math.min(...candidates.map((racer) => racer.position));
  const tied = candidates
    .filter((racer) => racer.position === trailing)
    .sort(
      (first, second) =>
        race.turnOrder.indexOf(first.ownerId) -
        race.turnOrder.indexOf(second.ownerId)
    );
  // The player who drew the card chooses among a tie; prefer their own runner
  // so the automatic resolution follows that intent.
  const drawerOwnerId = race.racers.find(
    (racer) => racer.instanceId === triggerRacerId
  )?.ownerId;
  const target =
    tied.find((racer) => racer.ownerId === drawerOwnerId) ?? tied[0];
  if (!target) return state;

  return context.movementEngine.move(
    state,
    {
      racerInstanceId: target.instanceId,
      amount: 7,
      movementType: "TRACK_MOVE",
      countsAsMove: false,
      countsForPassing: true,
      triggersOnStop: true,
      resolutionChainId: `${state.id}:twist:feast:${state.eventSequence}`
    },
    { track }
  ).state;
}

function seasonFinaleShowdown(
  state: GameState,
  track: TrackDefinition,
  context: TwistContext
): GameState {
  const race = state.currentRace!;
  if (race.twist?.showdownResolved === true) return state;
  const reversed = race.twist?.reversed === true;

  const contenders = race.racers
    .filter((racer) => !racer.eliminated && !racer.finished)
    .sort(
      (first, second) =>
        (reversed
          ? first.position - second.position
          : second.position - first.position) ||
        race.turnOrder.indexOf(first.ownerId) -
          race.turnOrder.indexOf(second.ownerId)
    )
    .slice(0, 2);

  if (contenders.length < 2) {
    return withTwist(state, (twist) => ({
      ...twist,
      showdownResolved: true
    }));
  }

  const corner = getSecondCorner(track) ?? 15;
  const finish = reversed ? 0 : track.finishPosition;
  const positions = [corner, corner];
  let active = 0;
  let next = state;
  let rounds = 0;

  const hasWon = (position: number): boolean =>
    reversed ? position <= 0 : position >= track.finishPosition;

  while (
    !hasWon(positions[0]!) &&
    !hasWon(positions[1]!) &&
    rounds < 1000
  ) {
    const rolled = rollDieForGame(next, context.random);
    next = rolled.state;
    positions[active] =
      positions[active]! + (reversed ? -rolled.roll.result : rolled.roll.result);
    rounds += 1;
    if (hasWon(positions[active]!)) break;
    active = 1 - active;
  }

  const winnerIndex = hasWon(positions[0]!) ? 0 : 1;
  const winner = contenders[winnerIndex]!;
  const loser = contenders[1 - winnerIndex]!;
  const winnerPosition = finish;
  const loserPosition = reversed
    ? Math.max(1, positions[1 - winnerIndex]!)
    : Math.min(positions[1 - winnerIndex]!, track.finishPosition - 1);

  const racers = next.currentRace!.racers.map((racer) => {
    if (racer.instanceId === winner.instanceId) {
      return {
        ...racer,
        position: winnerPosition,
        finished: true,
        finishPosition: 1,
        tripped: false
      };
    }
    if (racer.instanceId === loser.instanceId) {
      return {
        ...racer,
        position: loserPosition,
        finished: true,
        finishPosition: 2,
        tripped: false
      };
    }
    return racer;
  });

  const placements: Placement[] = [
    {
      racerInstanceId: winner.instanceId,
      playerId: winner.ownerId,
      position: 1,
      pointsAwarded: state.settings.scoringTable[0] ?? 0
    },
    {
      racerInstanceId: loser.instanceId,
      playerId: loser.ownerId,
      position: 2,
      pointsAwarded: state.settings.scoringTable[1] ?? 0
    }
  ];

  return withTwist(
    {
      ...next,
      currentRace: {
        ...next.currentRace!,
        racers,
        placements
      }
    },
    (twist) => ({ ...twist, showdownResolved: true })
  );
}

function swapMeet(state: GameState, random: RandomSource): GameState {
  const race = state.currentRace!;
  if (race.twist?.swapMeetResolved === true) return state;

  // Draw only from unclaimed runners, so two teams cannot end up with the
  // same card and the swapped-in runner is still selectable next race.
  const claimed = new Set<string>();
  for (const player of state.players) {
    for (const racerId of player.racers) claimed.add(racerId);
    for (const racerId of player.usedRacerIds) claimed.add(racerId);
  }
  for (const racer of race.racers) claimed.add(racer.racerId);
  const pool = racerPool(state).filter((racerId) => !claimed.has(racerId));
  let remaining = [...pool];
  const swaps: Array<{ ownerId: string; from: string; to: string }> = [];
  const racers = race.racers.map((racer): RacerState => {
    if (racer.eliminated || racer.finished || remaining.length === 0) {
      return racer;
    }
    const index = random.nextUint32() % remaining.length;
    const racerId = remaining[index]!;
    remaining = remaining.filter((_, candidate) => candidate !== index);
    swaps.push({ ownerId: racer.ownerId, from: racer.racerId, to: racerId });
    // The new runner inherits the old runner's exact position and state; only
    // its identity (and therefore its card abilities) changes.
    return { ...racer, racerId, activeAbilities: [] };
  });

  // The old runner returns to the pool, and the new card joins the team.
  const players = state.players.map((player) => {
    const playerSwaps = swaps.filter((swap) => swap.ownerId === player.id);
    if (playerSwaps.length === 0) return player;
    const racersForPlayer = [...player.racers];
    for (const swap of playerSwaps) {
      const index = racersForPlayer.indexOf(swap.from);
      if (index >= 0) racersForPlayer[index] = swap.to;
      else racersForPlayer.push(swap.to);
    }
    const used = new Set(player.usedRacerIds);
    for (const swap of playerSwaps) used.delete(swap.from);
    return {
      ...player,
      racers: Array.from(new Set(racersForPlayer)),
      usedRacerIds: Array.from(used)
    };
  });

  return withTwist(
    { ...state, players, currentRace: { ...race, racers } },
    (twist) => ({ ...twist, swapMeetResolved: true })
  );
}

function racerPool(state: GameState): string[] {
  const pool: string[] =
    state.settings.expansionSet === "second_wind"
      ? [...SECOND_WIND_RACER_IDS]
      : state.settings.expansionSet === "combined"
        ? [...RACER_IDS, ...SECOND_WIND_RACER_IDS]
        : [...RACER_IDS];

  if (state.settings.customRacersEnabled === true) {
    pool.push(...CUSTOM_RACER_IDS);
  }
  return Array.from(new Set(pool));
}

function shuffleCards(
  cards: readonly TwistCardId[],
  random: RandomSource
): TwistCardId[] {
  const shuffled = [...cards];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swap = random.nextUint32() % (index + 1);
    const value = shuffled[index]!;
    shuffled[index] = shuffled[swap]!;
    shuffled[swap] = value;
  }
  return shuffled;
}

function logEffect(
  state: GameState,
  type: string,
  data: Record<string, unknown>,
  actorRacerId?: string
): GameState {
  const race = state.currentRace;
  if (!race) return state;
  const sequence = state.eventSequence + 1;
  const entry = {
    sequence,
    type,
    data,
    ...(actorRacerId === undefined ? {} : { actorRacerId })
  };
  const log = [...(race.effectLog ?? []), entry];
  return {
    ...state,
    eventSequence: sequence,
    currentRace: {
      ...race,
      effectLog: log.length > MAX_EFFECT_LOG_ENTRIES
        ? log.slice(log.length - MAX_EFFECT_LOG_ENTRIES)
        : log
    }
  };
}

const MAX_EFFECT_LOG_ENTRIES = 150;

/** True when the given twist card is currently active in this race. */
export function hasActiveTwist(
  race: RaceState | null | undefined,
  card: TwistCardId
): boolean {
  return race?.twist?.activeCards.includes(card) === true;
}
