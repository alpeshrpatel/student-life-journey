export type Topic =
  "connectivity" | "safety" | "money" | "transport" | "food" | "health" | "activities" | "other";

/** First match in this order wins. */
export const TOPIC_KEYWORDS: readonly { topic: Topic; patterns: readonly RegExp[] }[] = [
  {
    topic: "connectivity",
    patterns: [/\be?sim\b/i, /\bphone plan\b/i, /\bwi-?fi\b/i, /\binternet\b/i, /\bdata plan\b/i],
  },
  {
    topic: "safety",
    patterns: [/\bsafe(?:ty)?\b/i, /\bdanger(?:ous)?\b/i, /\bscam\b/i, /\bemergency\b/i],
  },
  {
    topic: "money",
    patterns: [
      /\bbank\b/i,
      /\bbudget\b/i,
      /\bcash\b/i,
      /\bcards?\b/i,
      /\bcosts?\b/i,
      /\brent\b/i,
      /\bafford\b/i,
    ],
  },
  {
    topic: "transport",
    patterns: [
      /\bbus(?:es)?\b/i,
      /\btrain\b/i,
      /\bmetro\b/i,
      /\bbike\b/i,
      /\bcar\b/i,
      /\bride\b/i,
      /\btransit\b/i,
    ],
  },
  {
    topic: "food",
    patterns: [/\bgrocer(?:y|ies)\b/i, /\beat\b/i, /\bfood\b/i, /\bcook(?:ing)?\b/i],
  },
  {
    topic: "health",
    patterns: [/\bdoctor\b/i, /\bpharmac(?:y|ies)\b/i, /\bclinic\b/i, /\binsurance\b/i],
  },
  {
    topic: "activities",
    patterns: [/\bgym\b/i, /\bclubs?\b/i, /\bfriends?\b/i, /\bthings to do\b/i],
  },
];

export function tagTopic(message: string): Topic {
  for (const { topic, patterns } of TOPIC_KEYWORDS) {
    if (patterns.some((p) => p.test(message))) return topic;
  }
  return "other";
}
