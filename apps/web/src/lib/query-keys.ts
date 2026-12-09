import type { QueryClient } from "@tanstack/react-query";

/**
 * Every query key in the app. Screens import keys from here; no string-literal keys
 * elsewhere. Keys do not contain the user ID: the cache is cleared on sign-out and
 * whenever the signed-in user changes.
 */
export const queryKeys = {
  me: ["me"] as const,
  config: ["config"] as const,
  dashboard: ["dashboard"] as const,
  plan: ["plan"] as const,
  pastPlans: ["plan", "past"] as const,
  tasks: (status?: "OPEN" | "DONE" | "DISMISSED") => ["tasks", status ?? "ALL"] as const,
  relocation: ["relocation"] as const,
  housingOptions: ["housing", "options"] as const,
  essentialPlaces: (category: string) => ["places", "essential", category] as const,
  savedPlaces: ["places", "saved"] as const,
  notifications: ["notifications"] as const,
  conversation: ["concierge", "conversation"] as const,
  autocomplete: (q: string) => ["geo", "autocomplete", q] as const,
};

/** Which query-key prefixes to invalidate after each kind of change. */
export const invalidates = {
  taskChanged: [["tasks"], ["dashboard"], ["plan"]],
  planRegenerated: [["plan"], ["tasks"], ["dashboard"]],
  relocationChanged: [
    ["relocation"],
    ["dashboard"],
    ["plan"],
    ["tasks"],
    ["housing"],
    ["places"],
    ["me"],
  ],
  profileChanged: [["me"], ["dashboard"], ["relocation"], ["housing"]],
  housingOptionChanged: [["housing"]],
  savedPlaceChanged: [["places", "saved"]],
  conversationChanged: [["concierge"]],
} as const;

/** Invalidates every query whose key starts with one of the prefixes for `kind`. */
export async function invalidate(
  client: QueryClient,
  kind: keyof typeof invalidates,
): Promise<void> {
  await Promise.all(
    invalidates[kind].map((prefix) => client.invalidateQueries({ queryKey: [...prefix] })),
  );
}
