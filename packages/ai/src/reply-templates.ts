import { z } from "zod";
import type { UserContext } from "./context/user-context";
import type { Facts } from "./core/types";
import { PlaceSummarySchema, type PlaceCategory, type PlaceSummary } from "./tools/ports";

export const GENERIC_SAFE_REPLY =
  "I couldn't answer that safely. Try asking in a different way, or open your plan.";

const CATEGORY_WORDS: Record<PlaceCategory, string> = {
  GROCERY: "grocery stores",
  PHARMACY: "pharmacies",
  HEALTHCARE: "clinics and hospitals",
  TRANSIT: "transit stops",
  LAUNDRY: "laundries",
};

const word = (message: string, re: string): boolean =>
  new RegExp(`\\b(?:${re})\\b`, "i").test(message);

/** Which kind of place a message is about; groceries when nothing else matches. */
export function placeCategoryFromMessage(message: string): PlaceCategory {
  if (word(message, "pharmacy|pharmacies|medicine")) return "PHARMACY";
  if (word(message, "doctor|clinic|hospital")) return "HEALTHCARE";
  if (word(message, "laundry|laundromat")) return "LAUNDRY";
  if (word(message, "bus|train|metro|station|stop")) return "TRANSIT";
  return "GROCERY";
}

/** Metric only: the Places screen is the precise view and converts to the user's units. */
function distance(meters: number): string {
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

const PLACES_UNAVAILABLE = "I can't check nearby places right now. Open Places to try again.";
const isCategory = (v: unknown): v is PlaceCategory => typeof v === "string" && v in CATEGORY_WORDS;

/**
 * The reply for the PLACES intent. It reads the `searchEssentialPlaces` result (and `placeCategory`,
 * `destination`) from the facts; every number in it is a distance from that result.
 */
export function placesReply(facts: Facts, _locale: string): string {
  void _locale;
  const unavailable = Array.isArray(facts.unavailable) ? (facts.unavailable as unknown[]) : [];
  const parsed = z.array(PlaceSummarySchema).safeParse(facts.searchEssentialPlaces);
  if (unavailable.includes("searchEssentialPlaces") || !parsed.success) return PLACES_UNAVAILABLE;
  const places: PlaceSummary[] = parsed.data.slice(0, 4);
  const category = isCategory(facts.placeCategory)
    ? facts.placeCategory
    : isCategory(places[0]?.category)
      ? places[0].category
      : "GROCERY";
  const words = CATEGORY_WORDS[category];
  const near =
    typeof facts.destination === "string" && facts.destination !== "" ? facts.destination : "you";
  if (places.length === 0)
    return `I couldn't find any ${words} near ${near}. Open Places to search again.`;
  const first = places[0];
  const checked = first?.fetchedAt?.slice(0, 10);
  const demo = places.some((p) => /demo/i.test(p.source));
  const lines = places.map((p) => `${p.name} — ${distance(p.distanceMeters)}`);
  return [
    `Closest ${words} to ${near}:`,
    ...lines,
    `Source: ${first?.source ?? "unknown"}${checked ? `, checked ${checked}` : ""}.`,
    ...(demo ? ["Demo data — not real places."] : []),
    "Open Places to save one.",
  ].join("\n");
}

/** Three questions that fit where the person is in the move. */
export function suggestedQuestions(userContext: UserContext): string[] {
  const first =
    userContext.journey.phase === "PRE_ARRIVAL"
      ? "What do I need to do before my flight?"
      : "What should I do today?";
  const housing =
    userContext.housing.status === "SECURED"
      ? "What should I buy for my first shop?"
      : "Can I afford this place?";
  const third =
    userContext.journey.phase === "PRE_ARRIVAL"
      ? "How should I get around in week one?"
      : "Where is the nearest pharmacy?";
  return [first, housing, third];
}
