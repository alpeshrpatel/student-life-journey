/** Search and group filter (S-R2-067). The query stays in the page and its address. */
import { all, one, reveal, setParam, swap } from "./dom.js";
import { filterSites, type Filterable } from "./filter-core.js";

const search = one<HTMLInputElement>("[data-search]");
const chips = all<HTMLButtonElement>("[data-filter]");
const sections = all("[data-group]");
const cards = all("[data-site]");
const status = one("[data-status]");
const empty = one("[data-empty]");
const sites: Filterable[] = cards.map((card) => {
  const section = card.closest<HTMLElement>("[data-group]")!;
  return {
    id: card.dataset.site!,
    group: section.dataset.group!,
    // The "opens in a new tab" note is the same on every card, so it is left out.
    text: [
      card.querySelector("b")!.firstChild!.textContent,
      card.querySelector("small")!.textContent,
      section.querySelector("h2")!.textContent,
    ].join(" "),
  };
});

const params = new URL(location.href).searchParams;
let group = chips.some((c) => c.dataset.filter === params.get("group")) ? params.get("group")! : "";
search.value = params.get("q") ?? "";

function apply(): void {
  const shown = new Set(filterSites(sites, { query: search.value, group }));
  cards.forEach((card) => (card.hidden = !shown.has(card.dataset.site!)));
  sections.forEach(
    (section) => (section.hidden = !section.querySelector("[data-site]:not([hidden])")),
  );
  chips.forEach((chip) => {
    const chosen = chip.dataset.filter === group;
    chip.setAttribute("aria-checked", String(chosen));
    chip.tabIndex = chosen ? 0 : -1;
  });
  status.textContent = `${shown.size} ${shown.size === 1 ? "site" : "sites"}`;
  empty.hidden = shown.size > 0;
  one("[data-empty-text]").textContent = status.dataset.none!.replace("{query}", search.value);
}

function choose(next: string): void {
  group = next;
  setParam("group", group);
  swap(apply);
}

/** Shows every site again; the needs picker calls this before it jumps to a group. */
export function clearFilter(): void {
  search.value = "";
  group = "";
  setParam("q", "");
  setParam("group", "");
  apply();
}

reveal("[data-js='filter']");
search.addEventListener("input", () => {
  setParam("q", search.value);
  apply();
});
search.addEventListener("keydown", (event) => {
  if (event.key === "Enter") one("[data-results]").scrollIntoView();
});
chips.forEach((chip, index) => {
  chip.addEventListener("click", () => choose(chip.dataset.filter!));
  chip.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = chips[(index + step + chips.length) % chips.length]!;
    next.focus();
    choose(next.dataset.filter!);
  });
});
one("[data-clear]").addEventListener("click", () => {
  clearFilter();
  search.focus();
});
apply();
