export const CLIENT_EVENTS = [
  "room:join",
  "room:ready",
  "room:chat",
  "game:draft:select",
  "game:race:select-racer",
  "game:turn:roll",
  "game:turn:reroll",
  "game:turn:move",
  "game:ability:activate",
  "game:ability:decline",
  "game:ability:select-target",
  "game:duel:roll",
  "game:prediction:submit",
  "game:reconnect",
  "game:request-state"
] as const;

export const SERVER_EVENTS = [
  "room:updated",
  "room:player-joined",
  "room:player-left",
  "game:started",
  "game:state-updated",
  "game:dice-rolled",
  "game:racer-moved",
  "game:ability-triggered",
  "game:ability-resolved",
  "game:trip-applied",
  "game:racer-eliminated",
  "game:racer-finished",
  "game:race-completed",
  "game:race-started",
  "game:tournament-completed",
  "game:action-required",
  "game:player-disconnected",
  "game:player-reconnected",
  "game:error"
] as const;

export type ClientEvent = (typeof CLIENT_EVENTS)[number];
export type ServerEvent = (typeof SERVER_EVENTS)[number];

export const ENGINE_EVENTS = [
  "BEFORE_RACE",
  "RACER_TURN_STARTED",
  "RACER_TURN_ENDED",
  "BEFORE_MAIN_MOVE",
  "MAIN_MOVE_ROLLED",
  "MAIN_MOVE_RESOLVED",
  "RACER_MOVED",
  "RACER_PASSED",
  "RACER_STOPPED",
  "RACERS_SHARE_SPACE",
  "RACER_TRIPPED",
  "RACER_WARPED",
  "RACER_FINISHED",
  "RACER_ELIMINATED",
  "ABILITY_ACTIVATED",
  "DIE_REROLLED",
  "MAIN_MOVE_MODIFIER",
  "FINISH_REQUIREMENT_QUERY",
  "MOVEMENT_MODIFIER"
] as const;

export type EngineEvent = (typeof ENGINE_EVENTS)[number];
