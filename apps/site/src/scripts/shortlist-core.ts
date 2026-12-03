/** The saved-sites list with no DOM or storage, so `node --test` can run it. */
export const SHORTLIST_LIMIT = 100;

/** Reads stored data: unknown sites and repeats are dropped. */
export function clean(stored: string | null, known: ReadonlySet<string>): string[] {
  try {
    const value: unknown = JSON.parse(stored ?? "[]");
    if (!Array.isArray(value)) return [];
    const ids = value.filter((id): id is string => typeof id === "string" && known.has(id));
    return [...new Set(ids)].slice(0, SHORTLIST_LIMIT);
  } catch {
    return [];
  }
}

export function add(list: readonly string[], id: string): string[] {
  return list.includes(id) ? [...list] : [...list, id].slice(0, SHORTLIST_LIMIT);
}

export function remove(list: readonly string[], id: string): string[] {
  return list.filter((item) => item !== id);
}

/** One line per saved site: name and address. */
export function toText(
  list: readonly string[],
  known: ReadonlyMap<string, { name: string; url: string }>,
): string {
  return list.map((id) => `${known.get(id)!.name} ${known.get(id)!.url}`).join("\n");
}
