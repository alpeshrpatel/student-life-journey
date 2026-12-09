import { z } from "zod";

const Row = z.record(z.string(), z.unknown());

/** The download behind "Download my data": every table row the app stores about the caller. */
export const DataExportSchema = z.object({
  exportVersion: z.literal(1),
  generatedAt: z.string().datetime(),
  account: z.object({
    createdAt: z.string().datetime().nullable(),
    isGuest: z.boolean(),
    email: z.string().nullable(),
  }),
  profile: Row.nullable(),
  relocation: Row.nullable(),
  plans: z.array(Row),
  pastPlans: z.array(Row),
  tasks: z.array(Row),
  housingOptions: z.array(Row),
  savedPlaces: z.array(Row),
  conversation: Row.nullable(),
  messages: z.array(Row),
  feedback: z.array(Row),
  notifications: z.array(Row),
  notes: z.array(z.string()),
});
export type DataExport = z.infer<typeof DataExportSchema>;

/** Deleting needs the word, so a stray request cannot remove an account. */
export const DeleteAccountRequestSchema = z.object({ confirm: z.literal("DELETE") });
export type DeleteAccountRequest = z.infer<typeof DeleteAccountRequestSchema>;
