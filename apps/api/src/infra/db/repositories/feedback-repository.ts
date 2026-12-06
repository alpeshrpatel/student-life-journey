import type {
  FeedbackRepository,
  FeedbackRow,
} from "../../../modules/feedback/feedback-service.js";
import type { Db } from "../client.js";
import { feedback } from "../schema/index.js";

export class DrizzleFeedbackRepository implements FeedbackRepository {
  constructor(private readonly db: Db) {}

  async insert(row: FeedbackRow): Promise<void> {
    await this.db.insert(feedback).values({ ...row, createdAt: new Date(row.createdAt) });
  }
}
