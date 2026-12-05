export const GAME_PHASES = [
  "WAITING_FOR_PLAYERS",
  "LOBBY_READY",
  "DRAFTING",
  "RACE_PREPARATION",
  "RACING",
  "RACE_COMPLETE",
  "NEXT_RACE",
  "FINAL_SCORING",
  "GAME_COMPLETE",
  "PAUSED",
  "PLAYER_DISCONNECTED",
  "ABANDONED"
] as const;

export type GamePhase = (typeof GAME_PHASES)[number];
export type PlayerType = "HUMAN" | "BOT";
export type BotDifficulty = "EASY" | "NORMAL" | "HARD" | "EXPERT";
export type GameMode = "STANDARD" | "TWO_PLAYER" | "THREE_PLAYER_DOUBLE";
export type TrackId = "mild_mile" | "wild_wilds" | "whirly_world" | "twisty_twirl";
export type VerificationStatus = "UNVERIFIED" | "VERIFIED" | "BLOCKED";

export type MovementType =
  | "MAIN_MOVE"
  | "POWER_MOVE"
  | "TRACK_MOVE"
  | "WARP"
  | "SWAP"
  | "PULL"
  | "PUSH";

export interface MovementEvent {
  id: string;
  racerInstanceId: string;
  fromPosition: number;
  toPosition: number;
  movementType: MovementType;
  countsAsMove: boolean;
  countsForPassing: boolean;
  triggersOnStop: boolean;
  sourceAbilityId?: string;
  resolutionChainId: string;
}

export interface Modifier {
  id: string;
  sourceAbilityId: string;
  operation: "ADD" | "SUBTRACT" | "SET";
  value: number;
  appliesTo: "MAIN_MOVE" | "MOVEMENT_AMOUNT";
  expiresAt?: "END_OF_TURN" | "END_OF_RACE" | "AFTER_MAIN_MOVE";
}

export interface RacerState {
  instanceId: string;
  racerId: string;
  ownerId: string;
  position: number;
  tripped: boolean;
  eliminated: boolean;
  finished: boolean;
  finishPosition?: number;
  activeAbilities: string[];
  temporaryModifiers: Modifier[];
  temporaryData: Record<string, unknown>;
}

/** A token or counter placed on a track space for the current race. */
export interface BoardCounter {
  id: string;
  kind: string;
  position: number;
  ownerId?: string;
  ownerRacerId?: string;
  data?: Record<string, unknown>;
}

export interface Placement {
  racerInstanceId: string;
  playerId: string;
  position: number;
  pointsAwarded: number;
}

/** A runner removed by Time Imp Trample that rejoins the next race. */
export interface TwistNextRaceJoiner {
  ownerId: string;
  racerId: string;
  position: number;
}

/**
 * Race-local state for the Twisty Twirl twist deck. The deck is shuffled and
 * drawn once per race when the first runner crosses the twist boundary.
 *
 * Persistent card effects are represented by `activeCards` plus the concrete
 * fields below; `activeCards` is kept for display and for effects that are
 * evaluated from the card list directly.
 */
export interface TwistState {
  drawn: boolean;
  deck: string[];
  activeCards: string[];
  /** T-01: current Devourer position. */
  devourerPosition?: number;
  /** T-04: the race has been mirrored and now runs toward the old Start. */
  reversed?: boolean;
  /** T-05: Chaos Wand is active. */
  chaosWand?: boolean;
  /** T-05: player turns still to skip. */
  skippedTurns?: number;
  /** T-06: cumulative bonus added to every Main Move. */
  mainMoveBonus?: number;
  /** T-07: eliminate runners whose Main Move is 6+. */
  scryingPool?: boolean;
  /** T-08: pinata chips are on the board. */
  pinata?: boolean;
  /** T-09: fixed Main Move result per player. */
  fixedRolls?: Record<string, number>;
  /** T-10: runners that join the next race. */
  nextRaceJoiners?: TwistNextRaceJoiner[];
  /** T-12: the showdown has already been resolved. */
  showdownResolved?: boolean;
  /** T-13: the swap meet has already been resolved. */
  swapMeetResolved?: boolean;
}

export interface AbilityTrigger {
  id: string;
  abilityId: string;
  ownerRacerId: string;
  triggeringEvent: string;
  priority: number;
  optional: boolean;
  parameters: Record<string, unknown>;
  resolutionChainId: string;
  sourceEventId?: string;
}

export type TurnStage = "AWAITING_ROLL" | "AWAITING_MOVE" | "TURN_COMPLETE";

/**
 * Serializable record of an effect the engine resolved, kept so the web client
 * can play movement back one space at a time and announce each interruption.
 * Entries are ordered by `sequence` and only appended during resolution.
 */
export interface EffectLogEntry {
  sequence: number;
  type: string;
  actorRacerId?: string;
  actorPlayerId?: string;
  data: Record<string, unknown>;
}

export interface RaceState {
  raceNumber: number;
  trackId: TrackId;
  racers: RacerState[];
  turnOrder: string[];
  currentTurnIndex: number;
  activeRacerInstanceId: string | null;
  placements: Placement[];
  abilityQueue: AbilityTrigger[];
  movementHistory: MovementEvent[];
  boardCounters?: BoardCounter[];
  effectLog?: EffectLogEntry[];
  startingPlayerId: string;
  turnStage?: TurnStage;
  lastRoll?: number | null;
  rewardsAwarded?: boolean;
  eliminationOrder?: string[];
  activatedRacerIds?: string[];
  turnsTakenByPlayerId?: Record<string, number>;
  mainMoveOverride?: number | null;
  skipRoll?: boolean;
  tripAfterMove?: boolean;
  extraTurnPlayerId?: string | null;
  nextPlayerIdOverride?: string | null;
  turnStartPosition?: number | null;
  /** The die result from immediately before the current roll, for fan cards. */
  previousRoll?: number | null;
  /** Twisty Twirl twist-deck state; absent until the first twist is drawn. */
  twist?: TwistState;
}

export interface DraftPick {
  playerId: string;
  racerId: string;
  round: number;
  pickNumber: number;
}

export interface DraftState {
  mode: GameMode;
  round: number;
  totalRounds: number;
  revealedRacerIds: string[];
  remainingRacerIds: string[];
  draftOrder: string[];
  currentPickIndex: number;
  startingPlayerId: string;
  picks: DraftPick[];
  complete: boolean;
}

export interface PlayerState {
  id: string;
  type: PlayerType;
  name: string;
  racers: string[];
  usedRacerIds: string[];
  score: number;
  bronzeChips: number;
  /** Non-scoring counters kept by the player, such as food tokens. */
  counters?: Record<string, number>;
  draftOrder: number;
  connected: boolean;
  userId?: string;
  isHost: boolean;
  isReady: boolean;
  botDifficulty?: BotDifficulty;
}

export interface RaceResult {
  raceNumber: number;
  trackId: TrackId;
  placements: Placement[];
  pointsByPlayerId: Record<string, number>;
}

export interface TournamentState {
  totalRaces: number;
  currentRaceNumber: number;
  trackSequence: TrackId[];
  raceResults: RaceResult[];
  winnerIds?: string[];
}

export interface PendingAction {
  id: string;
  type: string;
  playerId: string;
  optional: boolean;
  abilityId?: string;
  prompt: string;
  parameters: Record<string, unknown>;
}

/**
 * One action a player may currently take, as enumerated authoritatively by the
 * server. The web client, bots, and tests all consume this same shape.
 */
export interface LegalAction {
  type: string;
  label: string;
  description: string;
  playerId: string;
  parameters: Record<string, unknown>;
  available: boolean;
  reason?: string;
}

export interface GameState {
  id: string;
  version: number;
  phase: GamePhase;
  players: PlayerState[];
  tournament: TournamentState;
  currentRace: RaceState | null;
  currentTurnPlayerId: string | null;
  pendingActions: PendingAction[];
  eventSequence: number;
  settings: GameSettings;
  random: RandomState;
  draft: DraftState | null;
}

/**
 * Player-facing projection of authoritative game state. Internal RNG state and
 * event sequence are intentionally omitted.
 */
export type GameView = Omit<
  GameState,
  "id" | "eventSequence" | "random"
> & {
  gameId: string;
};

export interface RandomState {
  algorithm: "xoshiro128**" | "test-scripted";
  state: string;
  rollCount: number;
}

export interface GameSettings {
  mode: GameMode;
  maxPlayers: number;
  trackSequence: TrackId[];
  scoringTable: number[];
  allowBots: boolean;
  privateRoom: boolean;
expansionSet: "original" | "second_wind" | "combined";
  /** Adds the fan-made racer pool to the draft when true. */
  customRacersEnabled?: boolean;
}

export interface GameAction {
  gameId: string;
  actionId: string;
  expectedVersion: number;
  type: string;
  payload: Record<string, unknown>;
}

export interface DomainEvent {
  id: string;
  gameId: string;
  sequence: number;
  type: string;
  actorId: string | null;
  payload: Record<string, unknown>;
  previousHash: string | null;
  eventHash: string;
  createdAt: string;
}

export interface ActionAccepted {
  ok: true;
  state: GameState;
  events: DomainEvent[];
}

export interface ActionRejected {
  ok: false;
  code:
    | "STALE_VERSION"
    | "DUPLICATE_ACTION"
    | "INVALID_ACTION"
    | "NOT_YOUR_TURN"
    | "GAME_NOT_ACTIVE";
  message: string;
  currentVersion: number;
}

export type ActionResult = ActionAccepted | ActionRejected;
