import type { Intent } from "../schemas/intent";
import type { BaseAgent } from "./base-agent";
import { ConciergeAgent } from "./concierge-agent";
import { HousingAgent } from "./housing-agent";
import { PlanningAgent } from "./planning-agent";

export class AgentRegistry {
  private readonly byIntent = new Map<Intent, BaseAgent>();
  private readonly agents: BaseAgent[] = [];

  register(agent: BaseAgent): void {
    for (const intent of agent.intents) {
      if (this.byIntent.has(intent)) throw new Error(`Intent ${intent} already has an agent`);
    }
    for (const intent of agent.intents) this.byIntent.set(intent, agent);
    this.agents.push(agent);
  }

  forIntent(intent: Intent): BaseAgent | null {
    return this.byIntent.get(intent) ?? null;
  }

  list(): string[] {
    return this.agents.map((a) => a.name);
  }
}

/** Every concierge agent, registered once. Later agent stories add their agent here. */
export function createDefaultAgentRegistry(): AgentRegistry {
  const registry = new AgentRegistry();
  registry.register(new PlanningAgent());
  registry.register(new HousingAgent());
  registry.register(new ConciergeAgent());
  return registry;
}
