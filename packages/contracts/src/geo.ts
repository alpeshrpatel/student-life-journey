import { z } from "zod";

export const AutocompleteQuerySchema = z.object({ q: z.string().trim().min(3).max(80) });

export const AutocompleteResponseSchema = z.object({
  suggestions: z
    .array(z.object({ label: z.string(), countryCode: z.string().length(2).nullable() }))
    .max(5),
});
export type AutocompleteResponse = z.infer<typeof AutocompleteResponseSchema>;
