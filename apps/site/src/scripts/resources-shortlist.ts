/** Saved sites, kept on this device (S-R2-068). Nothing is sent anywhere. */
import { all, one } from "./dom.js";
import { add, clean, remove, toText } from "./shortlist-core.js";

const KEY = "slj.resources.shortlist";

/** `null` when storage is blocked; the buttons and panel then stay hidden. */
function storage(): Storage | null {
  try {
    localStorage.setItem(`${KEY}.probe`, "1");
    localStorage.removeItem(`${KEY}.probe`);
    return localStorage;
  } catch {
    return null;
  }
}

function start(store: Storage): void {
  const panel = one("[data-shortlist]");
  const cards = all("[data-site]").map((card) => ({
    id: card.dataset.site!,
    button: card.querySelector("button")!,
    name: card.querySelector("b")!.firstChild!.textContent!.trim(),
    url: card.querySelector("a")!.getAttribute("href")!,
  }));
  const known = new Map(cards.map(({ id, name, url }) => [id, { name, url }]));
  const ids = new Set(known.keys());
  const items = one("[data-saved]");
  const copy = one<HTMLButtonElement>("[data-copy]");
  const fallback = one<HTMLTextAreaElement>("[data-text-copy]");
  const copyLabel = copy.textContent;
  let list = clean(store.getItem(KEY), ids);

  function render(): void {
    items.replaceChildren(
      ...list.map((id) => {
        const site = known.get(id)!;
        const li = document.createElement("li");
        const link = document.createElement("a");
        Object.assign(link, { href: site.url, target: "_blank", rel: "noopener noreferrer" });
        link.textContent = site.name;
        const drop = document.createElement("button");
        drop.type = "button";
        drop.textContent = "×";
        drop.setAttribute("aria-label", `${panel.dataset.remove} ${site.name}`);
        drop.addEventListener("click", () => update(remove(list, id)));
        li.append(link, drop);
        return li;
      }),
    );
    for (const { id, button, name } of cards) {
      const saved = list.includes(id);
      const word = saved ? `${panel.dataset.savedWord}:` : panel.dataset.saveWord;
      button.setAttribute("aria-pressed", String(saved));
      button.setAttribute("aria-label", `${word} ${name}`);
    }
    one("[data-count]").textContent = String(list.length);
    one("[data-none]").hidden = list.length > 0;
    one("[data-actions]").hidden = list.length === 0;
    copy.textContent = copyLabel;
    fallback.hidden = true;
  }

  function update(next: string[]): void {
    list = next;
    store.setItem(KEY, JSON.stringify(list));
    render();
  }

  cards.forEach(({ id, button }) => {
    button.hidden = false;
    button.addEventListener("click", () =>
      update(list.includes(id) ? remove(list, id) : add(list, id)),
    );
  });
  one("[data-wipe]").addEventListener("click", () => update([]));
  async function copyList(): Promise<void> {
    try {
      await navigator.clipboard.writeText(toText(list, known));
      copy.textContent = panel.dataset.copied!;
    } catch {
      fallback.hidden = false;
      fallback.value = toText(list, known);
      fallback.select();
    }
  }
  copy.addEventListener("click", () => void copyList());
  addEventListener("storage", (event) => {
    if (event.key !== KEY) return;
    list = clean(event.newValue, ids);
    render();
  });
  panel.hidden = false;
  // Rewrite only what is already there, so that a visit alone stores nothing.
  if (store.getItem(KEY) === null) render();
  else update(list);
}

const store = storage();
if (store) start(store);
