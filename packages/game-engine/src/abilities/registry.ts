import {
  ABILITY_DEFINITIONS,
  type AbilityDefinition
} from "@magical-athlete/game-data";
import type { AbilityHandler, AbilityRegistry } from "./types";

export class InMemoryAbilityRegistry implements AbilityRegistry {
  private readonly definitions = new Map<string, AbilityDefinition>();
  private readonly handlers = new Map<string, AbilityHandler>();

  constructor(definitions: readonly AbilityDefinition[] = ABILITY_DEFINITIONS) {
    for (const definition of definitions) {
      this.registerDefinition(definition);
    }
  }

  get(abilityId: string): AbilityDefinition | undefined {
    return this.definitions.get(abilityId);
  }

  getHandler(handlerId: string): AbilityHandler | undefined {
    return this.handlers.get(handlerId);
  }

  list(): AbilityDefinition[] {
    return [...this.definitions.values()];
  }

  listByRacer(racerId: string): AbilityDefinition[] {
    return this.list().filter((definition) => definition.racerId === racerId);
  }

  registerDefinition(definition: AbilityDefinition): void {
    if (this.definitions.has(definition.id)) {
      throw new Error(`Duplicate ability definition: ${definition.id}`);
    }
    this.definitions.set(definition.id, definition);
  }

  registerHandler(handlerId: string, handler: AbilityHandler): void {
    if (this.handlers.has(handlerId)) {
      throw new Error(`Duplicate ability handler: ${handlerId}`);
    }
    this.handlers.set(handlerId, handler);
  }
}
