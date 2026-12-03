/** Starts the tips ticker. Never under reduced motion; hover or focus stops it (CSS). */
const bar = document.querySelector<HTMLElement>("[data-bulletin]");
const still = matchMedia("(prefers-reduced-motion: reduce)");

const start = (): void => {
  bar?.classList.toggle("is-running", !still.matches);
};

start();
still.addEventListener("change", start);

export {};
