/**
 * Each group's cards sit in one row. The row drifts slowly from end to end and back while it is on
 * screen; the pointer or focus stops it, and the mouse wheel then moves the row instead of the page
 * until the row reaches an end. Reduced motion: no drift, the wheel still works.
 * Later, a group that outgrows its row gets its own page (future scope).
 */
const SPEED = 0.025; // pixels per millisecond: 25 px a second
const REST = 1800; // milliseconds to wait at each end

interface Row {
  el: HTMLElement;
  pos: number;
  dir: 1 | -1;
  restUntil: number;
  held: boolean;
  onScreen: boolean;
}

const still = matchMedia("(prefers-reduced-motion: reduce)");
const rows: Row[] = [...document.querySelectorAll<HTMLElement>("[data-row]")].map((el) => ({
  el,
  pos: 0,
  dir: 1,
  restUntil: 0,
  held: false,
  onScreen: false,
}));

const room = (el: HTMLElement): number => el.scrollWidth - el.clientWidth;

let last = 0;
function tick(now: number): void {
  const step = last ? Math.min(now - last, 64) : 0;
  last = now;
  if (!still.matches) {
    // All reads first, then all writes, so each frame lays out once (60fps-animation skill).
    const moving = rows
      .filter((row) => !row.held && row.onScreen && now >= row.restUntil)
      .map((row) => ({ row, max: row.el.offsetParent === null ? 0 : room(row.el) }))
      .filter(({ max }) => max > 1);
    for (const { row, max } of moving) {
      row.pos = Math.min(max, Math.max(0, row.pos + row.dir * SPEED * step));
      row.el.scrollLeft = row.pos;
      if (row.pos >= max || row.pos <= 0) {
        row.dir = row.pos >= max ? -1 : 1;
        row.restUntil = now + REST;
      }
    }
  }
  requestAnimationFrame(tick);
}

const watcher = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const row = rows.find((r) => r.el === entry.target);
    if (row) row.onScreen = entry.isIntersecting;
  }
});

for (const row of rows) {
  const hold = (value: boolean) => () => {
    row.held = value;
    // Carry on from wherever the visitor left the row.
    if (!value) row.pos = row.el.scrollLeft;
  };
  row.el.addEventListener("pointerenter", hold(true));
  row.el.addEventListener("pointerleave", hold(false));
  row.el.addEventListener("focusin", hold(true));
  row.el.addEventListener("focusout", hold(false));
  row.el.addEventListener(
    "wheel",
    (event) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const left = row.el.scrollLeft;
      const atEnd = event.deltaY > 0 ? left >= room(row.el) - 1 : left <= 0;
      if (atEnd) return; // let the page scroll on
      event.preventDefault();
      row.el.scrollLeft = left + event.deltaY;
      row.pos = row.el.scrollLeft;
    },
    { passive: false },
  );
  // Which edges fade: only where there is more to see (design critique: no half-cut cards).
  const edges = (): void => {
    const max = room(row.el);
    const left = row.el.scrollLeft;
    const edge = max <= 1 ? "none" : left <= 1 ? "start" : left >= max - 1 ? "end" : "middle";
    if (row.el.dataset.edge !== edge) row.el.dataset.edge = edge;
  };
  row.el.addEventListener("scroll", edges, { passive: true });
  edges();
  watcher.observe(row.el);
}

requestAnimationFrame(tick);

export {};
