/** Where a site's mark lives in public/logos, if it has one (ADR-0032). Build time only. */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { logoSlug } from "../content/resources.js";

const dir = join(process.cwd(), "public/logos");

export function logoSrc(name: string): string | undefined {
  // Subreddits carry Reddit's mark.
  const slug = name.startsWith("r/") ? "reddit" : logoSlug(name);
  for (const extension of ["webp", "svg"]) {
    if (existsSync(join(dir, `${slug}.${extension}`))) return `/logos/${slug}.${extension}`;
  }
  return undefined;
}
