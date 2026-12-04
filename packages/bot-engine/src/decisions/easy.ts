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
 * Foundation Easy bot: uniformly selects from server-provided legal choices.
 * Heuristics are added only after the rules engine can enumerate legal actions.
 */
export class EasyBot implements BotPlayer {
  readonly difficulty = "EASY" as const;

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
    return this.pick(context.legalActions, "No legal game actions");
  }

  async chooseAbilityTarget(context: AbilityContext): Promise<string | null> {
    if (context.legalTargetIds.length === 0) return null;
    return this.pick(context.legalTargetIds, "No legal ability targets");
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
