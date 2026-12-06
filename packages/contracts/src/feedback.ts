import { z } from "zod";

export const FeedbackKindSchema = z.enum(["problem", "idea", "praise", "source"]);
export type FeedbackKind = z.infer<typeof FeedbackKindSchema>;

export const FEEDBACK_MAX = 1000;

/** What the person typed, and where they were (the route path only, never a query string). */
export const FeedbackRequestSchema = z.object({
  kind: FeedbackKindSchema,
  message: z.string().trim().min(3).max(FEEDBACK_MAX),
  screen: z.string().max(60).optional(),
});
export type FeedbackRequest = z.infer<typeof FeedbackRequestSchema>;

export const FeedbackResponseSchema = z.object({ id: z.string() });
export type FeedbackResponse = z.infer<typeof FeedbackResponseSchema>;
