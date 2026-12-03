/** Starts the tips ticker, with a Pause button. Never under reduced motion. */
const bar = document.querySelector<HTMLElement>("[data-bulletin]");
const button = bar?.querySelector<HTMLButtonElement>(".bulletin__toggle");
const still = matchMedia("(prefers-reduced-motion: reduce)");

function set(paused: boolean): void {
  if (!bar || !button) return;
  bar.classList.toggle("is-paused", paused);
  button.setAttribute("aria-pressed", String(paused));
  button.textContent = paused ? button.dataset.play! : button.dataset.pause!;
}

function start(): void {
  if (!bar || !button) return;
  const moving = !still.matches;
  bar.classList.toggle("is-running", moving);
  button.hidden = !moving;
}

if (bar && button) {
  start();
  still.addEventListener("change", start);
  button.addEventListener("click", () => set(!bar.classList.contains("is-paused")));
}
