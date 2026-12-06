import {
  ActionUrlSchema,
  type NotificationDto,
  type NotificationListResponse,
} from "@slj/contracts";
import type { Clock, IdGenerator } from "@slj/domain";
import { NotFoundError, ValidationError } from "../../shared/errors.js";

export interface NotificationPayload {
  key: string;
  title: string;
  body: string;
  actionUrl: string;
}

export interface NotificationRow extends NotificationPayload {
  id: string;
  userId: string;
  readAt: number | null;
  createdAt: number;
}

export interface NotificationRepository {
  /** Inserts unless the person already has this key. True when a row was added. */
  insertIfNew(row: NotificationRow): Promise<boolean>;
  /** Newest first, with the unread total, in one read. */
  list(userId: string, limit: number): Promise<{ rows: NotificationRow[]; unread: number }>;
  /** False when the notification is not this person's. Marking a read one is a no-op. */
  markRead(userId: string, id: string, now: number): Promise<boolean>;
  markAllRead(userId: string, now: number): Promise<void>;
  /** Keys the person already has, for the reminder scan. */
  keysFor(userIds: string[]): Promise<Map<string, string[]>>;
}

const LIST_LIMIT = 50;

export function toNotificationDto(row: NotificationRow): NotificationDto {
  return {
    id: row.id,
    key: row.key,
    title: row.title,
    body: row.body,
    actionUrl: row.actionUrl,
    read: row.readAt !== null,
    createdAt: new Date(row.createdAt).toISOString(),
  };
}

/** Reminders for the bell. The text is fixed by code and never holds amounts, addresses or task titles. */
export class NotificationService {
  constructor(
    private readonly deps: { repo: NotificationRepository; clock: Clock; ids: IdGenerator },
  ) {}

  /** Idempotent by (person, key): true when a new reminder was created. */
  async create(userId: string, payload: NotificationPayload): Promise<boolean> {
    if (!ActionUrlSchema.safeParse(payload.actionUrl).success) {
      throw new ValidationError("A reminder can only open a page inside the app");
    }
    return this.deps.repo.insertIfNew({
      ...payload,
      id: this.deps.ids.next(),
      userId,
      readAt: null,
      createdAt: this.deps.clock.now(),
    });
  }

  async list(userId: string): Promise<NotificationListResponse> {
    const { rows, unread } = await this.deps.repo.list(userId, LIST_LIMIT);
    return { notifications: rows.map(toNotificationDto), unreadCount: unread };
  }

  async markRead(userId: string, id: string): Promise<void> {
    if (!(await this.deps.repo.markRead(userId, id, this.deps.clock.now()))) {
      throw new NotFoundError("Notification");
    }
  }

  async markAllRead(userId: string): Promise<void> {
    await this.deps.repo.markAllRead(userId, this.deps.clock.now());
  }
}
