/**
 * The Destinations map (destinations.astro, components/world-map.astro):
 * - point at a continent (its land, its pins or its switch) and the map zooms to it and names its
 *   cities; leave the map and it goes back to the continent picked in the switch;
 * - point at a city and its photo card opens beside the pin;
 * - click a city to open its guide (or the app with the city filled in, while it has none);
 * - click a continent to pick it, like its switch, which also filters the list under the map.
 * On touch screens a first tap on a continent zooms in, and a tap on a city then opens it.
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

  /** The continent only pointed at, which zooms the map without filtering the list. */
  let peek: string | null = null;
  /** The city whose card is open. */
  let open: string | null = null;
  let peekTimer = 0;
  let leaveTimer = 0;
  let cardTimer = 0;
  /**
   * Where the pointer stood when the map last moved. The land slides under a still pointer, and
   * the browser reports that as pointing at something new; only a real move counts.
   */
  let pointer = { x: 0, y: 0 };
  let stillAt: { x: number; y: number } | null = null;

  function render(): void {
    const view = peek ?? picked();
    if (root.dataset.view === view) return;
    root.dataset.view = view;
    stillAt = { ...pointer };
    follow();
  }

  function zoomTo(id: string | null, delay = 0): void {
    clearTimeout(peekTimer);
    clearTimeout(leaveTimer);
    peekTimer = window.setTimeout(() => {
      peek = id;
      render();
    }, delay);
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

  /** Keeps the card on its pin while the map zooms (700 ms in world-map.astro). */
  function follow(): void {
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

  const moved = (event: PointerEvent) =>
    !stillAt || Math.hypot(event.clientX - stillAt.x, event.clientY - stillAt.y) > 4;
  const hovers = (event: PointerEvent) => event.pointerType !== "touch";
  const pinOf = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<SVGGElement>(".pin") : null;
  const landOf = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<SVGGElement>(".land") : null;

  stage.addEventListener("pointermove", (event) => {
    pointer = { x: event.clientX, y: event.clientY };
    if (!moved(event)) return;
    stillAt = null;
    // A card whose pin slid away during a zoom closes once the pointer moves off it.
    if (open && pinOf(event.target)?.dataset.place !== open && !cardTimer) {
      cardTimer = window.setTimeout(() => showCard(null), 140);
    }
  });

  stage.addEventListener("pointerover", (event) => {
    if (!hovers(event) || !moved(event)) return;
    clearTimeout(leaveTimer);
    const pin = pinOf(event.target);
    if (pin) {
      showCard(pin.dataset.place!);
      if (root.dataset.view !== pin.dataset.continent) zoomTo(pin.dataset.continent!, 180);
      return;
    }
    const land = landOf(event.target);
    if (land && root.dataset.view !== land.dataset.continent) {
      zoomTo(land.dataset.continent!, 160);
    }
  });

  stage.addEventListener("pointerout", (event) => {
    if (!hovers(event) || !moved(event)) return;
    const from = pinOf(event.target);
    if (from && pinOf(event.relatedTarget) !== from) {
      cardTimer = window.setTimeout(() => showCard(null), 140);
    }
    const land = landOf(event.target);
    if (land && landOf(event.relatedTarget) !== land && !pinOf(event.relatedTarget)) {
      // Moving off a continent before its zoom starts cancels it.
      clearTimeout(peekTimer);
    }
  });

  stage.addEventListener("pointerleave", (event) => {
    if (!hovers(event)) return;
    clearTimeout(peekTimer);
    showCard(null);
    leaveTimer = window.setTimeout(() => {
      peek = null;
      render();
    }, 350);
  });

  let lastPointer = "mouse";
  stage.addEventListener("pointerdown", (event) => (lastPointer = event.pointerType));

  stage.addEventListener("click", (event) => {
    const pin = pinOf(event.target);
    if (pin) {
      // On a touch screen the first tap on a far-away continent's city zooms in to it first.
      if (lastPointer === "touch" && root.dataset.view !== pin.dataset.continent) {
        zoomTo(pin.dataset.continent!);
        return;
      }
      go(pin, event);
      return;
    }
    const land = landOf(event.target);
    if (land) {
      const radio = radios.find((r) => continentOf(r) === land.dataset.continent);
      if (radio && !radio.checked) {
        radio.checked = true;
        radio.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
  });

  // The continent switch: picking one settles the map there; pointing at one previews it.
  radios.forEach((radio) => {
    radio.addEventListener("change", () => {
      clearTimeout(peekTimer);
      peek = null;
      render();
    });
    const chip = radio.closest("label");
    chip?.addEventListener("pointerenter", (event) => {
      if (hovers(event)) zoomTo(continentOf(radio));
    });
    chip?.addEventListener("pointerleave", (event) => {
      if (!hovers(event)) return;
      leaveTimer = window.setTimeout(() => {
        peek = null;
        render();
      }, 350);
    });
  });

  // "Whole world" on the badge is a label for the world radio; it must also end a preview.
  stage.querySelectorAll(".map-badge__back").forEach((back) =>
    back.addEventListener("click", () => {
      peek = null;
      render();
    }),
  );

  addEventListener("resize", place);
  render();
}
