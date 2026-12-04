import {
  PLAYER_COUNT_BY_MODE,
  getDraftRacerIds
} from "@magical-athlete/game-data";
import type {
  DraftState,
  GameMode,
  GameState
} from "@magical-athlete/shared";
import type { RandomSource } from "../rng/random";
import { transitionPhase } from "../state/transitions";

interface DraftConfig {
  totalRounds: number;
  revealCount: number;
}

export function startDraft(
  state: GameState,
  random: RandomSource,
  startingPlayerId: string,
  racerIds?: string[]
): GameState {
  const playerIds = state.players.map((player) => player.id);
  const startingIndex = playerIds.indexOf(startingPlayerId);
  if (startingIndex < 0) {
    throw new Error(`Unknown starting player: ${startingPlayerId}`);
  }
  const limits = PLAYER_COUNT_BY_MODE[state.settings.mode];
  if (playerIds.length < limits.min || playerIds.length > limits.max) {
    throw new RangeError(
      `${state.settings.mode} requires ${limits.min}-${limits.max} players.`
    );
  }

  const config = getDraftConfig(state.settings.mode, playerIds.length);
const pool =
    racerIds ??
    getDraftRacerIds(state.settings.customRacersEnabled === true);
  const shuffled = shuffle(pool, random);
  const revealedRacerIds = shuffled.slice(0, config.revealCount);
  const remainingRacerIds = shuffled.slice(config.revealCount);
  const draft: DraftState = {
    mode: state.settings.mode,
    round: 1,
    totalRounds: config.totalRounds,
    revealedRacerIds,
    remainingRacerIds,
    draftOrder: getDraftOrder(state.settings.mode, playerIds, startingIndex, 1),
    currentPickIndex: 0,
    startingPlayerId,
    picks: [],
    complete: false
  };

  const drafting = transitionPhase(state, "DRAFTING");
  return {
    ...drafting,
    draft,
    random: {
      ...drafting.random,
      state: random.serialize()
    }
  };
}

export function selectDraftRacer(
  state: GameState,
  playerId: string,
  racerId: string
): GameState {
  if (state.phase !== "DRAFTING" || !state.draft) {
    throw new Error("Racers can only be drafted during the draft phase.");
  }
  const draft = state.draft;
  if (draft.complete) {
    throw new Error("The draft is already complete.");
  }

  const expectedPlayerId = draft.draftOrder[draft.currentPickIndex];
  if (expectedPlayerId !== playerId) {
    throw new Error(`It is not ${playerId}'s draft pick.`);
  }
  if (!draft.revealedRacerIds.includes(racerId)) {
    throw new Error(`${racerId} is not available to draft.`);
  }

  const player = state.players.find((candidate) => candidate.id === playerId);
  if (!player) {
    throw new Error(`Unknown player: ${playerId}`);
  }

  const players = state.players.map((candidate) =>
    candidate.id === playerId
      ? { ...candidate, racers: [...candidate.racers, racerId] }
      : candidate
  );
  const picks = [
    ...draft.picks,
    {
      playerId,
      racerId,
      round: draft.round,
      pickNumber: draft.picks.length + 1
    }
  ];
  const revealedRacerIds = draft.revealedRacerIds.filter(
    (candidate) => candidate !== racerId
  );
  const nextPickIndex = draft.currentPickIndex + 1;
  const roundComplete = nextPickIndex >= draft.draftOrder.length;

  if (!roundComplete) {
    return {
      ...state,
      players,
      draft: {
        ...draft,
        revealedRacerIds,
        picks,
        currentPickIndex: nextPickIndex
      }
    };
  }

  if (draft.round >= draft.totalRounds) {
    const completedDraft: DraftState = {
      ...draft,
      revealedRacerIds: [],
      picks,
      currentPickIndex: nextPickIndex,
      complete: true
    };
    const preparation = transitionPhase(state, "RACE_PREPARATION");
    return {
      ...preparation,
      players,
      draft: completedDraft
    };
  }

  const nextRound = draft.round + 1;
  const config = getDraftConfig(draft.mode, state.players.length);
  const nextRevealed = draft.remainingRacerIds.slice(0, config.revealCount);
  const nextRemaining = draft.remainingRacerIds.slice(config.revealCount);
  const playerIds = state.players.map((candidate) => candidate.id);
  const startingIndex = playerIds.indexOf(draft.startingPlayerId);

  return {
    ...state,
    players,
    draft: {
      ...draft,
      round: nextRound,
      revealedRacerIds: nextRevealed,
      remainingRacerIds: nextRemaining,
      draftOrder: getDraftOrder(
        draft.mode,
        playerIds,
        startingIndex,
        nextRound
      ),
      currentPickIndex: 0,
      picks
    }
  };
}

export function getDraftOrder(
  mode: GameMode,
  playerIds: string[],
  startingIndex: number,
  round: number
): string[] {
  if (mode === "TWO_PLAYER") {
    if (playerIds.length !== 2) {
      throw new Error("Two-player draft requires exactly two players.");
    }
    const otherIndex = (startingIndex + 1) % 2;
    const firstRound = [0, 1, 1, 0, 0, 1, 1, 0];
    const pattern =
      round === 1 ? firstRound : firstRound.map((value) => (value === 0 ? 1 : 0));
    return pattern.map((value) =>
      value === 0 ? playerIds[startingIndex]! : playerIds[otherIndex]!
    );
  }

  const count = playerIds.length;
  const startIndex = (startingIndex + round - 1) % count;
  const forward = Array.from(
    { length: count },
    (_, index) => playerIds[(startIndex + index) % count]!
  );
  return [...forward, ...[...forward].reverse()];
}

function getDraftConfig(mode: GameMode, playerCount: number): DraftConfig {
  switch (mode) {
    case "STANDARD":
      return { totalRounds: 2, revealCount: playerCount * 2 };
    case "TWO_PLAYER":
      return { totalRounds: 2, revealCount: 8 };
    case "THREE_PLAYER_DOUBLE":
      return { totalRounds: 4, revealCount: 6 };
  }
}

function shuffle<T>(items: T[], random: RandomSource): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const other = randomIndex(random, index + 1);
    [items[index], items[other]] = [items[other]!, items[index]!];
  }
  return items;
}

function randomIndex(random: RandomSource, maximum: number): number {
  const limit = Math.floor(0x100000000 / maximum) * maximum;
  let value = random.nextUint32();
  while (value >= limit) {
    value = random.nextUint32();
  }
  return value % maximum;
}
