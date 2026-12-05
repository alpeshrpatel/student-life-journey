import type { Intent } from "../../schemas/intent";

export interface TitledItem {
  title: string;
  reason?: string;
}

/** Reads a value from the facts without trusting its shape. */
function titled(value: unknown): TitledItem[] {
  if (!Array.isArray(value)) return [];
  const out: TitledItem[] = [];
  for (const v of value as unknown[]) {
    if (
      typeof v === "object" &&
      v !== null &&
      "title" in v &&
      typeof v.title === "string" &&
      v.title !== ""
    ) {
      const reason =
        "reason" in v && typeof v.reason === "string" && v.reason !== "" ? v.reason : undefined;
      out.push(reason === undefined ? { title: v.title } : { title: v.title, reason });
    }
  }
  return out;
}
const text = (v: unknown): string | null =>
  typeof v === "string" && v.trim() !== "" ? v.trim() : null;
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

function numbered(items: TitledItem[]): string {
  return items.map((t, i) => `${i + 1}. ${t.title}${t.reason ? ` (${t.reason})` : ""}`).join("\n");
}

export const FIRST_SHOP_LIST = [
  "Bread or rice",
  "Eggs",
  "Milk or an alternative",
  "Fruit and vegetables",
  "Pasta or noodles",
  "Cooking oil",
  "Salt and spices",
  "Tea or coffee",
  "Dish soap",
  "Toilet paper",
  "Toothpaste and soap",
  "A reusable bag",
];

const SUGGESTIONS =
  "You can ask me: What should I do today? Can I afford this place? Where is the nearest pharmacy?";

function status(facts: Record<string, unknown>): string {
  const dest = text(facts.destination) ?? "your new city";
  const journey = facts.journey;
  const days =
    typeof journey === "object" &&
    journey !== null &&
    "daysUntilArrival" in journey &&
    typeof journey.daysUntilArrival === "number"
      ? journey.daysUntilArrival
      : null;
  if (days === null) return `Here is where things stand for ${dest}.`;
  if (days > 0) return `${days} day${days === 1 ? "" : "s"} until you land in ${dest}.`;
  if (days === 0) return `Today is your arrival day in ${dest}.`;
  return `You have been in ${dest} for ${-days} day${days === -1 ? "" : "s"}.`;
}

const TRANSPORT_TEXT: Record<string, string> = {
  PUBLIC_TRANSIT: "public transit",
  WALKING: "walking",
  BIKE: "biking",
  CAR: "driving",
  RIDESHARE: "ride services",
};

/** The deterministic reply for a concierge intent. It reads only the facts it is given. */
export function conciergeFallback(intent: Intent, facts: Record<string, unknown>): string {
  const priorities = titled(facts.topPriorities);
  const open = titled(facts.openTasks);
  switch (intent) {
    case "TODAY_PLAN": {
      const top = (priorities.length ? priorities : open).slice(0, 3);
      if (top.length === 0) return `${status(facts)}\n\nOpen Tasks to see what to do next.`;
      return `${status(facts)}\n\nHere is what matters most right now:\n${numbered(top)}\n\nStart with the first one, and open Tasks to see the rest.`;
    }
    case "TOP_TASKS": {
      const top = (priorities.length ? priorities : open).slice(0, 5);
      if (top.length === 0) return "Open the Tasks tab to see your most important tasks.";
      return `Your most important open tasks:\n${numbered(top)}\n\nOpen Tasks to see them all.`;
    }
    case "FLIGHT_PREP": {
      const base = [
        "Phone connectivity sorted for when you land",
        "A plan for getting from the airport to your first night",
        "Documents and your first address saved where you can reach them offline",
        "Offline maps of the area downloaded",
      ].map((title) => ({ title }));
      const own = open.slice(0, 3);
      return `Before your flight, lock in:\n${numbered(base)}${own.length ? `\n\nFrom your own task list:\n${numbered(own)}` : ""}\n\nOpen Tasks to tick them off.`;
    }
    case "AFFORDABILITY":
      return "To check whether a place fits, open the Housing tab and enter its rent and the costs you know. The numbers and the verdict come from your own entries.";
    case "PLACES":
      return "Open the Places tab to find groceries, pharmacies and transit stops near you. Check opening hours before you go.";
    case "SHOPPING_LIST":
      return `For your first shop, keep it simple:\n${FIRST_SHOP_LIST.map((i) => `- ${i}`).join("\n")}`;
    case "TRANSPORTATION": {
      const prefs = strings(facts.transportPrefs)
        .map((p) => TRANSPORT_TEXT[p])
        .filter((p): p is string => p !== undefined);
      const pref = prefs[0] ?? "public transit";
      return `You prefer ${pref}. In week one, keep it flexible: try one round trip to the place you will go most often, note what it costs, then decide whether a pass makes sense. Ask me where the nearest transit stop is.`;
    }
    case "OUT_OF_SCOPE":
      return "That is outside what I cover. I can help with your move: your next tasks, housing costs, essentials nearby and getting around. What would you like to start with?";
    case "EMERGENCY":
      return "If you or someone near you is in danger, contact your local emergency services now. Once you are safe, I can help with practical next steps.";
    case "GENERAL":
      return `${status(facts)}\n\n${SUGGESTIONS}`;
  }
}

export const GENERIC_REPLY = `I do not have enough details to answer that yet. ${SUGGESTIONS}`;
