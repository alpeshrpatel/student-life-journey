import { AiError } from "../core/errors";
import type {
  AIProvider,
  StreamChunk,
  StructuredRequest,
  StructuredResult,
  TextRequest,
  TextResult,
} from "../core/provider";
import type { BudgetPort } from "../core/types";
import { costMicroUsd } from "../providers/pricing";

/**
 * Refuses paid calls once the budget is exhausted and charges each successful call to the port.
 * No database access here: the service flushes the port's total once in its own batch.
 * Never wrap the heuristic provider with this decorator.
 */
export function withBudget(inner: AIProvider, port: BudgetPort): AIProvider {
  const gate = (userId: string | undefined): void => {
    if (port.level(userId) === "EXHAUSTED") {
      throw new AiError("BUDGET_EXCEEDED", "AI budget is used up", inner.id);
    }
  };
  return {
    id: inner.id,
    capabilities: inner.capabilities,
    async generateText(req: TextRequest): Promise<TextResult> {
      gate(req.userId);
      const r = await inner.generateText(req);
      port.addCost(req.userId, costMicroUsd(inner.id, r.usage));
      return r;
    },
    async generateStructured<T>(req: StructuredRequest<T>): Promise<StructuredResult<T>> {
      gate(req.userId);
      const r = await inner.generateStructured(req);
      port.addCost(req.userId, costMicroUsd(inner.id, r.usage));
      return r;
    },
    async *streamText(req: TextRequest): AsyncIterable<StreamChunk> {
      gate(req.userId);
      for await (const chunk of inner.streamText(req)) {
        if (chunk.type === "done") port.addCost(req.userId, costMicroUsd(inner.id, chunk.usage));
        yield chunk;
      }
    },
  };
}
