/** "What do you need?" (S-R2-069): show every site, then land on the group. */
import { all, one } from "./dom.js";
import { clearFilter } from "./resources-filter.js";

all<HTMLAnchorElement>("[data-need]").forEach((link) =>
  link.addEventListener("click", (event) => {
    event.preventDefault();
    clearFilter();
    const section = one(`[data-group="${link.dataset.need}"]`);
    section.scrollIntoView();
    section.querySelector<HTMLElement>("h2")!.focus({ preventScroll: true });
    section.classList.remove("is-found");
    requestAnimationFrame(() => section.classList.add("is-found"));
  }),
);
