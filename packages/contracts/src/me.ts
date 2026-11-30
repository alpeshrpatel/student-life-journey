import { z } from "zod";

export const MeResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string().email(),
    name: z.string().nullable(),
    image: z.string().nullable(),
  }),
  onboarded: z.boolean(),
});
export type MeResponse = z.infer<typeof MeResponseSchema>;
