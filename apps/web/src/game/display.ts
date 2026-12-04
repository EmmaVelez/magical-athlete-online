import {
  ABILITY_DEFINITIONS,
  getAnyRacer
} from "@magical-athlete/game-data";
import type {
  GameView,
  PendingAction,
  PlayerState,
  RacerState
} from "@magical-athlete/shared";
import type { LegalAction } from "./api";

export const PLAYER_COLORS = [
  "#2563eb",
  "#dc2626",
  "#059669",
  "#d97706",
  "#7c3aed",
  "#0891b2"
];

export function playerById(
  view: GameView,
  playerId: string
): PlayerState | undefined {
  return view.players.find((player) => player.id === playerId);
}

export function playerName(view: GameView, playerId: string | null): string {
  if (!playerId) return "Nobody";
  return playerById(view, playerId)?.name ?? playerId;
}

export function playerColor(view: GameView, playerId: string): string {
  const index = view.players.findIndex((player) => player.id === playerId);
  return PLAYER_COLORS[(index < 0 ? 0 : index) % PLAYER_COLORS.length]!;
}

export function hostPlayer(view: GameView): PlayerState | undefined {
  return view.players.find((player) => player.isHost);
}

export function racerDefinition(racerId: string) {
  return getAnyRacer(racerId);
}

export function racerName(racerId: string): string {
  return racerDefinition(racerId)?.name ?? titleCase(racerId);
}

export function racerAbilityName(racerId: string): string {
  return racerDefinition(racerId)?.abilityName ?? "No ability";
}

export function abilityName(abilityId: string | undefined): string {
  if (!abilityId) return "Ability";
  return (
    ABILITY_DEFINITIONS.find((ability) => ability.id === abilityId)?.name ??
    abilityId
  );
}

export function activeRacer(view: GameView): RacerState | undefined {
  const race = view.currentRace;
  if (!race?.activeRacerInstanceId) return undefined;
  return race.racers.find(
    (racer) => racer.instanceId === race.activeRacerInstanceId
  );
}

export function racerLabel(view: GameView, instanceId: string): string {
  const race = view.currentRace;
  const racer = race?.racers.find(
    (candidate) => candidate.instanceId === instanceId
  );
  if (!racer) return instanceId;
  const owner = playerById(view, racer.ownerId);
  return `${racerName(racer.racerId)} (${owner?.name ?? racer.ownerId})`;
}

export function optionLabel(
  view: GameView,
  pending: PendingAction,
  option: string
): string {
  const parameterName = String(pending.parameters.parameterName ?? "");
  if (
    parameterName === "targetRacerId" ||
    parameterName === "chosenRacerId" ||
    parameterName === "prediction"
  ) {
    if (parameterName === "prediction") {
      const isRacer = view.currentRace?.racers.some(
        (racer) => racer.instanceId === option
      );
      return isRacer ? racerLabel(view, option) : option;
    }
    return racerLabel(view, option);
  }
  if (parameterName === "targetPosition") {
    return `Space ${option}`;
  }
  if (parameterName === "targetPlayerId") {
    return playerName(view, option);
  }
  if (parameterName === "mode") {
    if (option === "MOVE_BACK_3") return "Move back 3 spaces";
    if (option === "ROLL_D6") return "Roll 1d6";
  }
  return option;
}

export function actionsFor(
  legalByPlayer: Record<string, LegalAction[]>,
  playerId: string
): LegalAction[] {
  return legalByPlayer[playerId] ?? [];
}

export function actionOf(
  actions: LegalAction[],
  type: string
): LegalAction | undefined {
  return actions.find((action) => action.type === type && action.available);
}

export function phaseLabel(phase: GameView["phase"]): string {
  switch (phase) {
    case "WAITING_FOR_PLAYERS":
      return "Waiting for players";
    case "LOBBY_READY":
      return "Lobby ready";
    case "DRAFTING":
      return "Drafting";
    case "RACE_PREPARATION":
      return "Race preparation";
    case "RACING":
      return "Racing";
    case "RACE_COMPLETE":
      return "Race complete";
    case "NEXT_RACE":
      return "Next race";
    case "FINAL_SCORING":
      return "Final scoring";
    case "GAME_COMPLETE":
      return "Tournament complete";
    case "PAUSED":
      return "Paused";
    case "PLAYER_DISCONNECTED":
      return "Player disconnected";
    case "ABANDONED":
      return "Abandoned";
  }
}

export function trackName(trackId: string | undefined): string {
  if (trackId === "mild_mile") return "Mild Mile";
  if (trackId === "wild_wilds") return "Wild Wilds";
  return "Unknown track";
}

export function titleCase(value: string): string {
  return value
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}