import { z } from "zod";
import { IsoInstantSchema } from "./common.js";

/** A path inside the app, never an address on another site. */
export const ActionUrlSchema = z
  .string()
  .startsWith("/")
  .max(120)
  .refine((value) => !value.startsWith("//"), "Must be an app path");

export const NotificationSchema = z.object({
  id: z.string(),
  key: z.string(),
  title: z.string(),
  body: z.string(),
  actionUrl: ActionUrlSchema,
  read: z.boolean(),
  createdAt: IsoInstantSchema,
});
export type NotificationDto = z.infer<typeof NotificationSchema>;

export const NotificationListResponseSchema = z.object({
  notifications: z.array(NotificationSchema).max(50),
  unreadCount: z.number().int(),
});
export type NotificationListResponse = z.infer<typeof NotificationListResponseSchema>;
