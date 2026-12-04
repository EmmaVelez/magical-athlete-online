import { PLAYER_COUNT_BY_MODE } from "@magical-athlete/game-data";
import type {
  BotDifficulty,
  GameSettings,
  GameState,
  PlayerState,
  PlayerType
} from "@magical-athlete/shared";
import { SeededRandomSource } from "../rng/random";

export interface NewGamePlayer {
  id: string;
  name: string;
  type: PlayerType;
  userId?: string;
  botDifficulty?: BotDifficulty;
}

export interface CreateGameInput {
  id: string;
  settings: GameSettings;
  players: NewGamePlayer[];
  seed: string;
}

export function createInitialGameState(input: CreateGameInput): GameState {
  const limits = PLAYER_COUNT_BY_MODE[input.settings.mode];
  if (input.players.length < limits.min || input.players.length > limits.max) {
    throw new RangeError(
      `${input.settings.mode} requires ${limits.min}-${limits.max} players; received ${input.players.length}.`
    );
  }

  const playerIds = new Set<string>();
  for (const player of input.players) {
    if (playerIds.has(player.id)) {
      throw new Error(`Duplicate player ID: ${player.id}`);
    }
    playerIds.add(player.id);
  }

  if (input.settings.scoringTable.length === 0) {
    throw new Error("A scoring table is required.");
  }

  const players: PlayerState[] = input.players.map((player, index) => ({
    id: player.id,
    type: player.type,
    name: player.name,
    racers: [],
    usedRacerIds: [],
    score: 0,
    bronzeChips: 0,
    draftOrder: index,
    connected: player.type === "BOT",
    isHost: index === 0,
    isReady: player.type === "BOT",
    ...(player.userId === undefined ? {} : { userId: player.userId }),
    ...(player.botDifficulty === undefined ? {} : { botDifficulty: player.botDifficulty })
  }));

  const random = new SeededRandomSource(input.seed);

  return {
    id: input.id,
    version: 1,
    phase: "WAITING_FOR_PLAYERS",
    players,
    tournament: {
      totalRaces: input.settings.trackSequence.length,
      currentRaceNumber: 0,
      trackSequence: [...input.settings.trackSequence],
      raceResults: []
    },
    currentRace: null,
    currentTurnPlayerId: null,
    pendingActions: [],
    eventSequence: 0,
    settings: {
      ...input.settings,
      trackSequence: [...input.settings.trackSequence],
      scoringTable: [...input.settings.scoringTable]
    },
    random: {
      algorithm: "xoshiro128**",
      state: random.serialize(),
      rollCount: 0
    },
    draft: null
  };
}
