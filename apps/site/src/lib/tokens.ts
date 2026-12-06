/**
 * Turns the app's `tokens.css` into plain custom properties. The app's file is written for Tailwind
 * (`@theme`), which a browser ignores; this keeps one source of colours without adding Tailwind here.
 * Light theme only: the landing page uses the "Tide Day" design.
 */
export function lightTokens(css: string): string {
  const start = css.indexOf("@theme {");
  const end = css.indexOf("\n}", start);
  if (start < 0 || end < 0) {
    throw new Error("tokens.css has no @theme block");
  }
  const declarations = css
    .slice(start + "@theme {".length, end)
    // Comments are for people reading tokens.css; every page inlines this block, so they are dropped.
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .filter((line) => !/:\s*initial;/.test(line))
    .join(" ");
  return `:root {${declarations}\n}`;
}
