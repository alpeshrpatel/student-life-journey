/** City hubs: one at a time. Without this script every hub is on the page. */
import { all, one, setParam, swap } from "./dom.js";

const hubs = all("[data-hub]");
const tiles = all<HTMLAnchorElement>("[data-city]");
/** Tiles, and other links that open a city (the slideshow captions). */
const openers = [...tiles, ...all<HTMLAnchorElement>("[data-city-link]")];

function show(id: string): void {
  hubs.forEach((hub) => (hub.hidden = hub.dataset.hub !== id));
  tiles.forEach((tile) => {
    if (tile.dataset.city === id) tile.setAttribute("aria-current", "true");
    else tile.removeAttribute("aria-current");
  });
}

const asked = new URL(location.href).searchParams.get("city");
show(tiles.find((t) => t.dataset.city === asked)?.dataset.city ?? tiles[0]!.dataset.city!);

openers.forEach((link) =>
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const id = link.dataset.city ?? link.dataset.cityLink!;
    swap(() => show(id));
    setParam("city", id);
    requestAnimationFrame(() => {
      const hub = one(`[data-hub="${id}"]`);
      hub.scrollIntoView({ block: "nearest" });
      hub.querySelector<HTMLElement>("h3")!.focus({ preventScroll: true });
    });
  }),
);
