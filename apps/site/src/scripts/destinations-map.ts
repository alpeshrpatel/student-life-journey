/**
 * The Destinations map (destinations/index.astro, components/world-map.astro):
 * - click a continent (its land or its switch) and the map zooms to it, names its main cities and
 *   filters the countries under the map; pointing alone never moves the map (founder, 2026-12-10);
 * - point at a city and its photo card opens beside the pin (one card, filled from the pin);
 * - click a city to open its guide, or its country page with the city picked out.
 * Touch screens cannot pick one pin out of a crowd, so there a tap anywhere on a continent zooms it
 * (the pins ignore touch in world-map.astro) and the country cards under the map are the way in.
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
  stage.querySelectorAll<HTMLElement>(".map-hint").forEach((hint) => (hint.hidden = false));

  // The one card every pin shares. Its photo and flag are made here and loaded on first use, so the
  // page does not fetch two hundred pictures nobody has pointed at.
  const card = stage.querySelector<HTMLElement>(".map-card")!;
  const photo = new Image(960, 640);
  photo.className = "map-card__photo";
  photo.alt = "";
  photo.decoding = "async";
  card.prepend(photo);
  const flag = new Image(21, 14);
  flag.alt = "";
  card.querySelector(".map-card__place")!.prepend(flag);
  const part = (name: string) => card.querySelector<HTMLElement>(`.map-card__${name}`)!;

  const continentOf = (radio: HTMLInputElement) => radio.id.replace(/^show-/, "");
  const picked = () => continentOf(radios.find((radio) => radio.checked) ?? radios[0]!);

  /** The city whose card is open, and the one the card's text was last written for. */
  let open: string | null = null;
  let filled: string | null = null;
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

  /** Writes a pin's city into the shared card. */
  function fill(id: string, pin: SVGGElement): void {
    if (filled === id) return;
    filled = id;
    const data = pin.dataset;
    photo.src = data.photo!;
    flag.src = `/flags/${data.code}.svg`;
    part("country").textContent = data.country!;
    part("name").textContent = data.name!;
    part("go").textContent = `${data.go} →`;
    part("credit").textContent = data.credit!;
    card.classList.toggle("map-card--guide", pin.classList.contains("pin--guide"));
  }

  function showCard(id: string | null): void {
    clearTimeout(cardTimer);
    cardTimer = 0;
    if (open === id) return;
    if (open) pins.get(open)?.classList.remove("is-hot");
    open = id;
    const pin = id ? pins.get(id) : undefined;
    if (id && pin) {
      fill(id, pin);
      root.dataset.card = id;
      pin.classList.add("is-hot");
      place();
    } else {
      delete root.dataset.card;
    }
  }

  /** Puts the open card beside its pin, on whichever side has room. */
  function place(): void {
    const dot = open && pins.get(open)?.querySelector(".pin__dot");
    if (!dot) return;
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

  stage.addEventListener("click", (event) => {
    const pin = pinOf(event.target);
    if (pin) {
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
