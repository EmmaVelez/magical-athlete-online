import type {
  BotDifficulty,
  GameMode,
  GameView,
  LegalAction,
  PlayerType,
  TrackId
} from "@magical-athlete/shared";

export type { GameView, LegalAction };

export interface CreateGameInput {
  players: Array<{
    id: string;
    name: string;
    type?: PlayerType;
    botDifficulty?: BotDifficulty;
  }>;
  mode: GameMode;
  trackSequence: TrackId[];
  scoringTable: number[];
  seed: string;
expansionSet: "original" | "second_wind" | "combined";
  customRacersEnabled?: boolean;
}

export interface ActionInput {
  type: string;
  playerId: string;
  payload?: Record<string, unknown>;
  expectedVersion?: number;
  actionId?: string;
}

async function parseError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    if (body.error) return body.error;
  } catch {
    // Fall through to the status text.
  }
  return response.statusText || `Request failed (${response.status})`;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    }
  });
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  return (await response.json()) as T;
}

export const gameApi = {
  async createGame(input: CreateGameInput): Promise<GameView> {
    return request<GameView>("/api/games", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },

  async getGame(gameId: string): Promise<GameView> {
    return request<GameView>(`/api/games/${encodeURIComponent(gameId)}`);
  },

  async getLegalActions(
    gameId: string,
    playerId: string
  ): Promise<LegalAction[]> {
    const result = await request<{ actions: LegalAction[] }>(
      `/api/games/${encodeURIComponent(gameId)}/legal-actions?playerId=${encodeURIComponent(playerId)}`
    );
    return result.actions;
  },

  async applyAction(
    gameId: string,
    action: ActionInput
  ): Promise<GameView> {
    return request<GameView>(
      `/api/games/${encodeURIComponent(gameId)}/actions`,
      {
        method: "POST",
        body: JSON.stringify({
          type: action.type,
          playerId: action.playerId,
          payload: action.payload ?? {},
          ...(action.expectedVersion === undefined
            ? {}
            : { expectedVersion: action.expectedVersion }),
          ...(action.actionId === undefined ? {} : { actionId: action.actionId })
        })
      }
    );
  }
};

export const DEFAULT_TRACK_SEQUENCE: TrackId[] = [
  "mild_mile",
  "wild_wilds",
  "mild_mile",
  "wild_wilds"
];

export const SECOND_WIND_TRACK_SEQUENCE: TrackId[] = [
  "whirly_world",
  "twisty_twirl",
  "whirly_world",
  "twisty_twirl"
];

export const COMBINED_TRACK_SEQUENCE: TrackId[] = [
  "mild_mile",
  "wild_wilds",
  "whirly_world",
  "twisty_twirl"
];

export const DEFAULT_SCORING_TABLE = [5, 3, 2, 1];

/**
 * Returns the track sequence for a given expansion set.
 */
export function trackSequenceForExpansion(
  expansionSet: "original" | "second_wind" | "combined",
  totalRaces: number = 4
): TrackId[] {
  const base =
    expansionSet === "original"
      ? DEFAULT_TRACK_SEQUENCE
      : expansionSet === "second_wind"
        ? SECOND_WIND_TRACK_SEQUENCE
        : COMBINED_TRACK_SEQUENCE;

  const result: TrackId[] = [];
  for (let i = 0; i < totalRaces; i++) {
    const track = base[i % base.length];
    if (!track) throw new Error(`No track at index ${i % base.length}`);
    result.push(track);
  }
  return result;
}