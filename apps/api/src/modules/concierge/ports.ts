import type { UnitOfWork } from "../../shared/unit-of-work.js";

export interface StoredMessage {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  agent: string | null;
  intent: string | null;
  createdAt: number;
}

export interface ConversationState {
  id: string | null;
  summary: string | null;
  summarizedTurns: number;
  totalMessages: number;
  /** The last 12 messages, oldest first. */
  recent: StoredMessage[];
}

export const MAX_MESSAGE_CHARS = 2000;

export interface ConversationRepository {
  /** One query batch. Returns an empty state (id null) when the user has no conversation yet. */
  load(userId: string): Promise<ConversationState>;
  /** Stages: create the conversation if needed, insert both messages, optionally update the summary. */
  stageTurn(
    uow: UnitOfWork,
    args: {
      userId: string;
      conversationId: string | null;
      newConversationId: string;
      user: StoredMessage;
      assistant: StoredMessage;
      summary?: { text: string; summarizedTurns: number };
      now: number;
    },
  ): void;
  /** Newest last, at most 50. */
  history(userId: string, limit: number): Promise<StoredMessage[]>;
  /** Deletes the conversation; its messages cascade. */
  clear(userId: string): Promise<void>;
}
