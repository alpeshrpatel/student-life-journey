import type { PromptModule } from "./types";

export class PromptRegistry {
  private readonly modules = new Map<string, PromptModule<never>>();

  register<V>(module: PromptModule<V>): void {
    if (this.modules.has(module.id)) throw new Error(`Prompt "${module.id}" is already registered`);
    this.modules.set(module.id, module);
  }

  get<V>(id: string): PromptModule<V> {
    const m = this.modules.get(id);
    if (!m) throw new Error(`Unknown prompt "${id}"`);
    return m;
  }

  list(): { id: string; version: number }[] {
    return [...this.modules.values()].map((m) => ({ id: m.id, version: m.version }));
  }
}

/** Empty here; each prompt story registers its module in this function. */
export function createDefaultPromptRegistry(): PromptRegistry {
  return new PromptRegistry();
}
