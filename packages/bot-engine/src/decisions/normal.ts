import type { LegalAction } from "@magical-athlete/shared";
import type { RandomSource } from "@magical-athlete/game-engine";
import type {
  AbilityContext,
  BotDecisionContext,
  BotPlayer,
  DraftContext,
  RaceSelectionContext
} from "../types";

/**
 * Preference order for action types. In practice the server exposes only one
 * turn action at a time, but the ordering keeps the bot stable if that changes
 * and makes its intent explicit.
 */
const ACTION_PRIORITY: Record<string, number> = {
  "GAME:FINALIZE": 0,
  "GAME:COMPLETE_RACE": 0,
  "GAME:NEXT_RACE": 0,
  "GAME:END_TURN": 1,
  "GAME:MOVE_RACER": 2,
  "GAME:ROLL_DIE": 3,
  "GAME:SELECT_RACER": 4,
  "GAME:DRAFT_PICK": 5,
  "GAME:START_DRAFT": 6,
  "GAME:READY_UP": 7,
  "GAME:ABILITY_DECISION": 8
};

/**
 * Normal bot: legal-choice-only heuristics. It advances turns, prefers racing
 * progress actions, drafts and selects with seeded variety, and targets the
 * racer furthest along the track when an ability asks for a target.
 *
 * The bot never invents an action: every choice comes from the legal-action
 * list supplied by the server.
 */
export class NormalBot implements BotPlayer {
  readonly difficulty = "NORMAL" as const;

  constructor(
    readonly id: string,
    private readonly random: RandomSource
  ) {}

  async chooseDraftRacer(context: DraftContext): Promise<string> {
    return this.pick(context.availableRacerIds, "No legal draft choices");
  }

  async chooseRaceRacer(context: RaceSelectionContext): Promise<string> {
    return this.pick(context.availableRacerIds, "No legal race-racer choices");
  }

  async chooseAction(context: BotDecisionContext): Promise<LegalAction> {
    const legal = context.legalActions.filter((action) => action.available);
    if (legal.length === 0) {
      throw new Error("No legal game actions");
    }

    let bestPriority = Number.POSITIVE_INFINITY;
    for (const action of legal) {
      bestPriority = Math.min(
        bestPriority,
        ACTION_PRIORITY[action.type] ?? 99
      );
    }
    const preferred = legal.filter(
      (action) => (ACTION_PRIORITY[action.type] ?? 99) === bestPriority
    );
    return this.pick(preferred, "No legal game actions");
  }

  async chooseAbilityTarget(context: AbilityContext): Promise<string | null> {
    if (context.legalTargetIds.length === 0) return null;

    const positions = new Map<string, number>();
    for (const racer of context.state.currentRace?.racers ?? []) {
      positions.set(racer.instanceId, racer.position);
    }

    // Lead-first targeting: interacting with the racer furthest along is a
    // reasonable default for both offensive and copy-style abilities. Targets
    // that are not racer instances keep their server-provided order.
    const ranked = [...context.legalTargetIds].sort(
      (left, right) =>
        (positions.get(right) ?? -1) - (positions.get(left) ?? -1)
    );
    return ranked[0] ?? null;
  }

  private pick<T>(items: readonly T[], errorMessage: string): T {
    if (items.length === 0) {
      throw new Error(errorMessage);
    }
    const index = this.random.nextUint32() % items.length;
    const item = items[index];
    if (item === undefined) {
      throw new Error(errorMessage);
    }
    return item;
  }
}