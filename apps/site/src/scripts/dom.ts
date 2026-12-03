/** Small helpers shared by the Resources page scripts. */
export const all = <T extends Element = HTMLElement>(selector: string): T[] => [
  ...document.querySelectorAll<T>(selector),
];
export const one = <T extends Element = HTMLElement>(selector: string): T =>
  document.querySelector<T>(selector)!;

/** Reveals the controls that only work with a script. */
export const reveal = (selector: string): void =>
  all(selector).forEach((el) => (el.hidden = false));

/** Runs a DOM change with a cross-fade where the browser can, and at once where it cannot. */
export function swap(change: () => void): void {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!still && "startViewTransition" in document) document.startViewTransition(change);
  else change();
}

export function setParam(name: string, value: string): void {
  const url = new URL(location.href);
  if (value) url.searchParams.set(name, value);
  else url.searchParams.delete(name);
  history.replaceState(null, "", url);
}
