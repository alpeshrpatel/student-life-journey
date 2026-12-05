import type { JSX } from "react";

/**
 * A thin bar along the top of the screen that fills as the page scrolls. CSS only: it is driven by
 * the browser's scroll timeline (app.css), so it costs no JavaScript, rewinds when you scroll back,
 * and stays hidden where scroll timelines or motion are not available.
 */
export function ScrollProgress(): JSX.Element {
  return <div className="scroll-progress" aria-hidden="true" />;
}
