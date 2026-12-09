/**
 * Words and photos inside the Home hero's animation (components/hero). Its own small file because
 * it ships to the browser with the animation; the hero's headline and button live in site.ts.
 * Imports nothing, so the Node tests can load it.
 */
export const stage = {
  pause: "Pause animation",
  play: "Play animation",
  /** The plan card the skyline turns into. A made-up example, like the old move-plan card. */
  card: {
    title: "Move plan · Boston",
    tasks: ["Book your first month", "Get a transit card", "Open a bank account"],
  },
  /** City covers in public/cities (credited in content/photo-credits.json). */
  photos: {
    windows: ["new-york", "seattle", "los-angeles"],
    door: "boston",
  },
} as const;
