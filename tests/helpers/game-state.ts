import type { TrackDefinition, TrackSpace } from "@magical-athlete/game-data";
import type {
  GameMode,
  GameState,
  RacerState,
  TrackId
} from "@magical-athlete/shared";
import {
  createInitialGameState,
  createRace,
  selectRacerForRace
} from "@magical-athlete/game-engine";

export function makeTestTrack(
  id: TrackId = "mild_mile",
  finishPosition = 10
): TrackDefinition {
  const spaces: TrackSpace[] = Array.from(
    { length: finishPosition + 1 },
    (_, index) => ({
      index,
      type: index === 0 ? "START" : index === finishPosition ? "FINISH" : "NORMAL"
    })
  );

  return {
    id,
    name: id === "mild_mile" ? "Mild Mile" : "Wild Wilds",
    spaces,
    corners: [Math.floor(finishPosition / 2)],
    finishPosition,
    layout: {
      coordinateSystem: "SVG_VIEWBOX",
      viewBox: "0 0 100 100",
      spaceCoordinates: []
    },
    verificationStatus: "VERIFIED",
    enabled: true,
    sourceNotes: ["Synthetic test track; not original board geometry."]
  };
}

export function makeRacer(
  instanceId: string,
  position: number,
  ownerId = "player-a",
  extra: Partial<RacerState> = {}
): RacerState {
  return {
    instanceId,
    racerId: `racer-${instanceId}`,
    ownerId,
    position,
    tripped: false,
    eliminated: false,
    finished: false,
    activeAbilities: [],
    temporaryModifiers: [],
    temporaryData: {},
    ...extra
  };
}

export interface TestGameOptions {
  mode?: GameMode;
  playerIds?: string[];
  racersByPlayer?: Record<string, string[]>;
  scoringTable?: number[];
}

export function makeTestGame(options: TestGameOptions = {}): GameState {
  const mode = options.mode ?? "STANDARD";
  const playerIds =
    options.playerIds ??
    (mode === "TWO_PLAYER"
      ? ["player-a", "player-b"]
      : ["player-a", "player-b", "player-c"]);
  const state = createInitialGameState({
    id: "game-test",
    settings: {
      mode,
      maxPlayers: playerIds.length,
      trackSequence: ["mild_mile", "wild_wilds", "mild_mile", "wild_wilds"],
      scoringTable: options.scoringTable ?? [5, 3, 2, 1],
      allowBots: true,
      privateRoom: true,
      expansionSet: "original"
    },
    players: playerIds.map((id, index) => ({
      id,
      name: `Player ${index + 1}`,
      type: "HUMAN"
    })),
    seed: "test-seed"
  });

  if (!options.racersByPlayer) return state;
  return {
    ...state,
    players: state.players.map((player) => ({
      ...player,
      racers: options.racersByPlayer?.[player.id] ?? []
    }))
  };
}

export function prepareRace(
  state: GameState,
  raceNumber: number,
  startingPlayerId: string,
  selections: Record<string, string[]>
): GameState {
  let next = state;
  if (next.phase === "WAITING_FOR_PLAYERS") {
    next = { ...next, phase: "DRAFTING" };
  }
  if (next.phase !== "RACE_PREPARATION") {
    if (next.phase !== "DRAFTING" && next.phase !== "NEXT_RACE") {
      throw new Error(`Cannot prepare race from ${next.phase}`);
    }
    next = createRace(next, raceNumber, startingPlayerId);
  }

  for (const [playerId, racerIds] of Object.entries(selections)) {
    for (const racerId of racerIds) {
      next = selectRacerForRace(next, playerId, racerId);
    }
  }
  return next;
}
