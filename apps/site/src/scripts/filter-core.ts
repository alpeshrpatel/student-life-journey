/** Search and group filtering with no DOM, so `node --test` can run it. */
export interface Filterable {
  id: string;
  group: string;
  /** Name, description and group title. */
  text: string;
}

export function normalise(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

/** The ids that match: every word of the query must appear, and the group, if one is chosen. */
export function filterSites(
  sites: readonly Filterable[],
  { query, group }: { query: string; group: string },
): string[] {
  const words = normalise(query).split(/\s+/);
  return sites
    .filter((site) => group === "" || site.group === group)
    .filter((site) => {
      const text = normalise(site.text);
      return words.every((word) => text.includes(word));
    })
    .map((site) => site.id);
}
