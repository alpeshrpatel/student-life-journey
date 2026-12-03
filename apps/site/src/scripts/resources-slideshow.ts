/**
 * The city slideshow: changes every 6 seconds while it is on screen, the tab is visible and nothing in
 * it has focus or the pointer. Reduced motion: it never advances.
 */
const root = document.querySelector<HTMLElement>("[data-slides]");
const DELAY = 6000;

if (root) {
  const slides = [...root.querySelectorAll<HTMLElement>("[data-slide]")];
  const dots = [...root.querySelectorAll<HTMLElement>(".slides__dots i")];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0;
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
    if (still.matches || held || !onScreen || document.hidden) return;
    timer = window.setTimeout(() => {
      show(current + 1);
      schedule();
    }, DELAY);
  };

  root.querySelector("[data-slide-dots]")!.removeAttribute("hidden");
  root.classList.add("is-live");
  show(0);
  schedule();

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
  still.addEventListener("change", schedule);
}
