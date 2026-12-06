import { z } from "zod";

export const ConfigResponseSchema = z.object({
  flags: z.record(z.string(), z.boolean()),
  minClientVersion: z.string(),
  legal: z.object({ privacyVersion: z.string(), termsVersion: z.string() }),
  /** Which ways to save a plan to an account are switched on. */
  signIn: z.object({ google: z.boolean() }),
});
export type ConfigResponse = z.infer<typeof ConfigResponseSchema>;
