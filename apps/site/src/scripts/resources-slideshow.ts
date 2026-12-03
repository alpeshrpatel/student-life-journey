/**
 * The city slideshow: changes every 6 seconds while it is on screen, the tab is visible, nothing in it
 * has focus or the pointer, and the visitor has not paused it. Reduced motion: it never advances alone.
 */
const root = document.querySelector<HTMLElement>("[data-slides]");
const DELAY = 6000;

if (root) {
  const slides = [...root.querySelectorAll<HTMLElement>("[data-slide]")];
  const dots = [...root.querySelectorAll<HTMLElement>(".slides__dots i")];
  const toggle = root.querySelector<HTMLButtonElement>("[data-toggle]")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0;
  let paused = still.matches;
  let onScreen = true;
  let held = false;
  let timer: number | undefined;

  const show = (index: number): void => {
    const next = (index + slides.length) % slides.length;
    // The next photo is shown (and so starts loading) one step ahead.
    const ahead = (next + 1) % slides.length;
    // Under reduced motion there is no cross-fade, so only the shown photo is on the page.
    const fade = !still.matches;
    slides.forEach((slide, i) => {
      slide.hidden = i !== next && (!fade || (i !== current && i !== ahead));
      slide.classList.toggle("is-current", i === next);
      slide.inert = i !== next;
    });
    dots.forEach((dot, i) => dot.classList.toggle("is-current", i === next));
    current = next;
  };

  const schedule = (): void => {
    window.clearTimeout(timer);
    if (paused || held || !onScreen || document.hidden) return;
    timer = window.setTimeout(() => {
      show(current + 1);
      schedule();
    }, DELAY);
  };

  const setPaused = (value: boolean): void => {
    paused = value;
    toggle.setAttribute("aria-pressed", String(value));
    toggle.setAttribute("aria-label", value ? toggle.dataset.play! : toggle.dataset.pause!);
    root.classList.toggle("is-paused", value);
    schedule();
  };

  root.querySelector("[data-slide-controls]")!.removeAttribute("hidden");
  root.classList.add("is-live");
  show(0);
  setPaused(paused);

  root.querySelector("[data-prev]")!.addEventListener("click", () => {
    show(current - 1);
    schedule();
  });
  root.querySelector("[data-next]")!.addEventListener("click", () => {
    show(current + 1);
    schedule();
  });
  toggle.addEventListener("click", () => setPaused(!paused));
  for (const [type, value] of [
    ["pointerenter", true],
    ["pointerleave", false],
    ["focusin", true],
    ["focusout", false],
  ] as const) {
    root.addEventListener(type, () => {
      held = value;
      schedule();
    });
  }
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver(([entry]) => {
    onScreen = entry!.isIntersecting;
    schedule();
  }).observe(root);
  still.addEventListener("change", () => setPaused(still.matches || paused));
}
