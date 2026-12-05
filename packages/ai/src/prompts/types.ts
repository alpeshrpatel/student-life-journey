import type { AiTask, ChatMessage } from "../core/provider";
import type { RenderedPrompt } from "../core/types";

export interface PromptModule<V> {
  readonly id: string;
  readonly version: number;
  readonly task: AiTask;
  system(vars: V): string;
  user(vars: V): string;
}

/** Renders a prompt as [system, ...history, user]. */
export function render<V>(
  module: PromptModule<V>,
  vars: V,
  history: ChatMessage[] = [],
): RenderedPrompt {
  return {
    promptId: module.id,
    promptVersion: module.version,
    messages: [
      { role: "system", content: module.system(vars) },
      ...history,
      { role: "user", content: module.user(vars) },
    ],
  };
}
