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
  parameters?: Record<string, unknown>;
  rulesNotes?: string[];
}
