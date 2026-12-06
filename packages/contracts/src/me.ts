import { z } from "zod";

export const ProfileSchema = z.object({
  displayName: z.string().nullable(),
  locale: z.enum(["en", "es", "zh-Hans"]),
  currency: z.string().regex(/^[A-Z]{3}$/),
  units: z.enum(["metric", "imperial"]),
  analyticsConsent: z.enum(["unset", "granted", "denied"]),
  /** Optional address for "Email me my plan"; never used to sign in. */
  contactEmail: z.string().trim().email().max(254).nullable(),
});
export type ProfileDto = z.infer<typeof ProfileSchema>;

export const MeResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string().email(),
    name: z.string().nullable(),
    image: z.string().nullable(),
    /** A guest account made on first visit; it has no real email and no sign-in method. */
    isGuest: z.boolean().optional(),
  }),
  onboarded: z.boolean(),
  profile: ProfileSchema,
  legal: z.object({ ageConfirmed: z.boolean(), needsAcceptance: z.boolean() }),
});
export type MeResponse = z.infer<typeof MeResponseSchema>;

export const UpdateMeRequestSchema = ProfileSchema.extend({
  displayName: z.string().trim().min(1).max(60).nullable(),
})
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to change" });
export type UpdateMeRequest = z.infer<typeof UpdateMeRequestSchema>;
