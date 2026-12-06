import type { FeedbackRequest } from "@slj/contracts";
import type { Clock, IdGenerator } from "@slj/domain";
import { containsCardNumber } from "../../shared/card-number.js";
import { ValidationError } from "../../shared/errors.js";
import type { BudgetService } from "../usage/ports.js";

export interface FeedbackRow {
  id: string;
  userId: string;
  kind: FeedbackRequest["kind"];
  message: string;
  screen: string | null;
  appVersion: string;
  platform: "web" | "ios" | "android";
  createdAt: number;
}

export interface FeedbackRepository {
  insert(row: FeedbackRow): Promise<void>;
}

export class FeedbackService {
  constructor(
    private readonly deps: {
      repo: FeedbackRepository;
      budget: BudgetService;
      clock: Clock;
      ids: IdGenerator;
    },
  ) {}

  /** Ten a day per person. Messages that hold a card number are refused, never stored. */
  async send(
    userId: string,
    input: FeedbackRequest,
    client: { appVersion: string; platform: "web" | "ios" | "android" },
  ): Promise<{ id: string }> {
    if (containsCardNumber(input.message)) {
      throw new ValidationError("Please remove card numbers before sending.");
    }
    await this.deps.budget.enforce(userId, "feedback");
    const id = this.deps.ids.next();
    await this.deps.repo.insert({
      id,
      userId,
      kind: input.kind,
      message: input.message,
      screen: input.screen ?? null,
      appVersion: client.appVersion,
      platform: client.platform,
      createdAt: this.deps.clock.now(),
    });
    return { id };
  }
}
