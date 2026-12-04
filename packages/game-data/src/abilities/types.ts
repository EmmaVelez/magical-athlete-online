export type AbilityTiming =
  | "before_race"
  | "start_turn"
  | "before_main_move"
  | "on_roll"
  | "on_move"
  | "on_pass"
  | "on_stop"
  | "on_turn_end"
  | "on_ability"
  | "passive";

export interface AbilityDefinition {
  id: string;
  racerId: string;
  name: string;
  originalDescription: string;
  timing: AbilityTiming;
  optional: boolean;
  trigger?: string;
  handler: string;
  /**
   * True when the ability only applies on its owner racer's own turn. Such
   * abilities are not offered when the triggering event belongs to a different
   * racer, so players are not prompted to activate them out of turn.
   */
  actorOnly?: boolean;
  /**
   * True when the ability only applies if its owner racer is listed among the
   * event's participants. Share-space abilities use this so a racer is not
   * prompted when two unrelated racers share a space.
   */
  participantOnly?: boolean;
  parameters?: Record<string, unknown>;
  rulesNotes?: string[];
}
