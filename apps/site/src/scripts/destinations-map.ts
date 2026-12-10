/**
 * The Destinations map (destinations.astro, components/world-map.astro):
 * - click a continent (its land or its switch) and the map zooms to it, names its cities and
 *   filters the list under the map; pointing alone never moves the map (founder, 2026-12-10);
 * - point at a city and its photo card opens beside the pin;
 * - click a city to open its guide (or the app with the city filled in, while it has none).
 * On touch screens a tap on a city of a continent not yet in view zooms there first.
 *
 * The script owns the zoom through `data-view` on #dest; without it the radio switch drives the map
 * in CSS. Zooming is a transform, so reduced motion (site.css) only makes it instant.
 */
export {};

const dest = document.getElementById("dest");
if (dest) init(dest);

function init(root: HTMLElement): void {
  const stage = root.querySelector<HTMLElement>(".dest__stage")!;
  const radios = [...root.querySelectorAll<HTMLInputElement>('input[name="continent"]')];
  const pins = new Map(
    [...stage.querySelectorAll<SVGGElement>(".pin")].map((pin) => [pin.dataset.place!, pin]),
  );
  const cards = new Map(
    [...stage.querySelectorAll<HTMLElement>(".map-card")].map((card) => [card.dataset.card!, card]),
  );
  stage.querySelectorAll<HTMLElement>(".map-hint").forEach((hint) => (hint.hidden = false));

  const continentOf = (radio: HTMLInputElement) => radio.id.replace(/^show-/, "");
  const picked = () => continentOf(radios.find((radio) => radio.checked) ?? radios[0]!);

  /** The city whose card is open. */
  let open: string | null = null;
  let cardTimer = 0;

  function render(): void {
    const view = picked();
    if (root.dataset.view === view) return;
    root.dataset.view = view;
    follow();
  }

  function pick(continent: string): void {
    const radio = radios.find((r) => continentOf(r) === continent);
    if (!radio || radio.checked) return;
    radio.checked = true;
    radio.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function showCard(id: string | null): void {
    clearTimeout(cardTimer);
    cardTimer = 0;
    if (open === id) return;
    if (open) pins.get(open)?.classList.remove("is-hot");
    open = id;
    if (id) {
      root.dataset.card = id;
      pins.get(id)?.classList.add("is-hot");
      place();
    } else {
      delete root.dataset.card;
    }
  }

  /** Puts the open card beside its pin, on whichever side has room. */
  function place(): void {
    const card = open && cards.get(open);
    const dot = open && pins.get(open)?.querySelector(".pin__dot");
    if (!card || !dot) return;
    const pin = dot.getBoundingClientRect();
    const box = stage.getBoundingClientRect();
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    const x = pin.left + pin.width / 2 - box.left;
    const y = pin.top + pin.height / 2 - box.top;
    const right = x + 20 + width <= box.width;
    const top = Math.min(Math.max(y - height / 2, 0), Math.max(box.height - height, 0));
    card.style.setProperty("--card-x", `${Math.round(right ? x + 20 : x - 20 - width)}px`);
    card.style.setProperty("--card-y", `${Math.round(top)}px`);
    card.style.setProperty("--card-origin", `${right ? "0" : "100%"} ${Math.round(y - top)}px`);
  }

  /** Keeps an open card on its pin while the map zooms (700 ms in world-map.astro). */
  function follow(): void {
    if (!open) return;
    const end = performance.now() + 760;
    const step = (now: number) => {
      place();
      if (now < end) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function go(pin: SVGGElement, event: MouseEvent): void {
    const href = pin.dataset.href;
    if (!href) return;
    if (event.metaKey || event.ctrlKey) window.open(href, "_blank", "noopener");
    else location.assign(href);
  }

  const hovers = (event: PointerEvent) => event.pointerType !== "touch";
  const pinOf = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<SVGGElement>(".pin") : null;
  const landOf = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<SVGGElement>(".land") : null;

  stage.addEventListener("pointerover", (event) => {
    if (!hovers(event)) return;
    const pin = pinOf(event.target);
    if (pin) showCard(pin.dataset.place!);
  });

  stage.addEventListener("pointerout", (event) => {
    if (!hovers(event)) return;
    const from = pinOf(event.target);
    if (from && pinOf(event.relatedTarget) !== from) {
      cardTimer = window.setTimeout(() => showCard(null), 140);
    }
  });

  stage.addEventListener("pointerleave", () => showCard(null));

  let lastPointer = "mouse";
  stage.addEventListener("pointerdown", (event) => (lastPointer = event.pointerType));

  stage.addEventListener("click", (event) => {
    const pin = pinOf(event.target);
    if (pin) {
      // On a touch screen the first tap on a far-away continent's city zooms in to it first.
      if (lastPointer === "touch" && root.dataset.view !== pin.dataset.continent) {
        pick(pin.dataset.continent!);
        return;
      }
      go(pin, event);
      return;
    }
    const land = landOf(event.target);
    if (land) pick(land.dataset.continent!);
  });

  radios.forEach((radio) => radio.addEventListener("change", render));

  addEventListener("resize", place);
  render();
}
