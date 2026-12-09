/** @jsxImportSource preact */
/**
 * The Home hero's animation, "From pin to porch" (storyboard in docs/plan/site/HOME_HERO.md).
 *
 * A Preact component: the React model (JSX, hooks) without a React runtime, which the site's
 * budget and build test rule out. The server renders the still frame (beat 23, the door open on
 * Boston), so the page looks finished with no script and under reduced motion. In the browser a
 * requestAnimationFrame loop calls the pure `seek(t)` and writes only transform, opacity and
 * clip-path. It stops off-screen, in a hidden tab, and on Pause.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { stage } from "../../content/hero";
import {
  type Box,
  COUNT,
  type Frame,
  geometry,
  LOOP,
  type Layout,
  PART,
  PARTS,
  seek,
  STILL,
  TEXT,
} from "./scene";

const PHONE = "(max-width: 759px)";
const STILL_FRAME = seek(STILL, "desk");
const DESK_BOXES = geometry("desk");

const em = (n: number) => `${Math.round(n * 100) / 100}em`;
function boxCss(box: Box | null) {
  if (!box) return "";
  return [
    box.left !== undefined && `left:${em(box.left)}`,
    box.top !== undefined && `top:${em(box.top)}`,
    box.width !== undefined && `width:${em(box.width)}`,
    box.height !== undefined && `height:${em(box.height)}`,
    box.font !== undefined && `--fs:${box.font}`,
    box.origin && `transform-origin:${box.origin}`,
  ]
    .filter(Boolean)
    .map((rule) => `${rule};`)
    .join("");
}

/** The server's inline style for part `i`: its size, and where the still frame puts it. */
function first(i: number) {
  const hidden = STILL_FRAME.opacity[i] === 0;
  const moved = hidden ? "" : `transform:${STILL_FRAME.transform[i]};`;
  const clip = !hidden && STILL_FRAME.clip[i] ? `clip-path:${STILL_FRAME.clip[i]};` : "";
  return `${boxCss(DESK_BOXES[i] ?? null)}${moved}${clip}${hidden ? "opacity:0;" : ""}`;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const photo = (id: string) => `/cities/${id}.webp`;

export default function PinToPorch() {
  const root = useRef<HTMLDivElement>(null);
  // Set by the loop once it starts; until then a press has nothing to drive.
  const control = useRef<(playing: boolean) => void>(() => undefined);
  const [playing, setPlaying] = useState(true);
  // The server sends only what the still frame shows; the rest of the city is added here, so the
  // page stays light and the window photos load after the page.
  const [full, setFull] = useState(false);

  useEffect(() => setFull(true), []);
  useEffect(() => {
    const el = root.current;
    if (!el || !full) return;
    const parts: HTMLElement[] = [];
    for (const node of el.querySelectorAll<HTMLElement>("[data-i]"))
      parts[Number(node.dataset.i)] = node;
    const scope = el.closest("section") ?? document;
    const words = TEXT.map((key) => scope.querySelector<HTMLElement>(`[data-k="${key}"]`));
    const phone = matchMedia(PHONE);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");

    let layout: Layout = phone.matches ? "phone" : "desk";
    let shown: Frame | null = null;
    const place = () => {
      geometry(layout).forEach((box, i) => {
        if (box) parts[i]!.style.cssText = `${boxCss(box)}`;
      });
      shown = null;
    };
    const draw = (t: number) => {
      const f = seek(t, layout);
      for (let i = 0; i < PARTS; i++) {
        const s = parts[i]!.style;
        if (!shown || f.transform[i] !== shown.transform[i]) s.transform = f.transform[i]!;
        if (!shown || f.opacity[i] !== shown.opacity[i]) s.opacity = String(f.opacity[i]);
        if (!shown || f.clip[i] !== shown.clip[i]) s.clipPath = f.clip[i]!;
      }
      words.forEach((word, i) => {
        if (!word || (shown && f.text[i] === shown.text[i])) return;
        if (TEXT[i] === "u") word.style.clipPath = f.text[i]!;
        else word.style.transform = f.text[i]!;
      });
      shown = f;
    };

    let t = STILL;
    let run = !reduce.matches;
    let onScreen = true;
    let held = false;
    let raf = 0;
    let before = 0;
    const tick = (now: number) => {
      // Time only moves while the loop runs, so a hidden tab picks up where it left off.
      t = (t + (before ? Math.min((now - before) / 1000, 0.1) : 0)) % LOOP;
      before = now;
      draw(t);
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      const go = run && onScreen && !held && !document.hidden;
      if (go && !raf) {
        before = 0;
        raf = requestAnimationFrame(tick);
      } else if (!go && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    control.current = (next) => {
      run = next;
      setPlaying(next);
      sync();
    };

    if (layout !== "desk") place();
    draw(t);
    el.dataset.ready = "";
    setPlaying(run);

    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      sync();
    });
    seen.observe(el);
    const onLayout = () => {
      layout = phone.matches ? "phone" : "desk";
      place();
      draw(t);
    };
    const onReduce = () => control.current(!reduce.matches);
    // Frame renders for review (scripts/render-hero.mjs) hold the loop on an exact time. The button
    // keeps its label, so a render looks like the page playing.
    const onSeek = (event: Event) => {
      t = Number((event as CustomEvent<number>).detail) % LOOP;
      held = true;
      sync();
      draw(t);
    };
    phone.addEventListener("change", onLayout);
    reduce.addEventListener("change", onReduce);
    document.addEventListener("visibilitychange", sync);
    el.addEventListener("hero-seek", onSeek);
    sync();
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      phone.removeEventListener("change", onLayout);
      reduce.removeEventListener("change", onReduce);
      document.removeEventListener("visibilitychange", sync);
      el.removeEventListener("hero-seek", onSeek);
    };
  }, [full]);

  return (
    <div class="p2p" ref={root}>
      <div class="p2p__stage" aria-hidden="true">
        <div class="p2p__cam" data-i={PART.cam} style={first(PART.cam)}>
          <div class="p2p__plane" data-i={PART.plane} style={first(PART.plane)}>
            <i class="p2p__map" />
            {full &&
              range(COUNT.blocks).map((i) => (
                <i class="p2p__block" data-i={PART.blocks + i} style={first(PART.blocks + i)} />
              ))}
            {full &&
              range(COUNT.lines).map((i) => (
                <i
                  class={i < 3 ? "p2p__line p2p__line--route" : "p2p__line"}
                  data-i={PART.lines + i}
                  style={first(PART.lines + i)}
                />
              ))}
            {full &&
              range(COUNT.towers).map((i) => {
                const at = PART.towers + i * 4;
                return (
                  <div class="p2p__tower" data-i={at} style={first(at)}>
                    <i
                      class={i < COUNT.windows ? "p2p__front p2p__front--photo" : "p2p__front"}
                      data-i={at + 1}
                      style={first(at + 1)}
                    />
                    <i class="p2p__side" data-i={at + 2} style={first(at + 2)} />
                    <i class="p2p__roof" data-i={at + 3} style={first(at + 3)} />
                  </div>
                );
              })}
            {full &&
              stage.photos.windows.map((id, i) => (
                <span class="p2p__win" data-i={PART.windows + i} style={first(PART.windows + i)}>
                  <img src={photo(id)} alt="" width={960} height={640} decoding="async" />
                </span>
              ))}
            {full && <i class="p2p__ring" data-i={PART.ring} style={first(PART.ring)} />}
            {full && (
              <span class="p2p__head" data-i={PART.head} style={first(PART.head)}>
                <b>{stage.card.title}</b>
              </span>
            )}
            {full &&
              stage.card.tasks.map((task, i) => (
                <span class="p2p__task" data-i={PART.texts + i} style={first(PART.texts + i)}>
                  <b>{task}</b>
                </span>
              ))}
            {full &&
              range(COUNT.rows).map((i) => (
                <i class="p2p__box" data-i={PART.boxes + i} style={first(PART.boxes + i)} />
              ))}
            {full &&
              range(COUNT.rows).map((i) => (
                <i class="p2p__tick" data-i={PART.ticks + i} style={first(PART.ticks + i)}>
                  <svg viewBox="0 0 16 16">
                    <path d="M3.5 8.5 6.8 11.5 12.5 4.8" />
                  </svg>
                </i>
              ))}
            <div class="p2p__door" data-i={PART.group} style={first(PART.group)}>
              <i class="p2p__frame" data-i={PART.frame} style={first(PART.frame)} />
              <span class="p2p__doorway" data-i={PART.doorway} style={first(PART.doorway)}>
                <img
                  src={photo(stage.photos.door)}
                  alt=""
                  width={960}
                  height={640}
                  decoding="async"
                />
              </span>
              <i class="p2p__leaf" data-i={PART.leaf} style={first(PART.leaf)}>
                <i class="p2p__knob" data-i={PART.knob} style={first(PART.knob)} />
              </i>
            </div>
          </div>
        </div>
      </div>
      <button type="button" class="p2p__pause" onClick={() => control.current(!playing)}>
        <span class="p2p__icon" aria-hidden="true" data-playing={playing ? "" : undefined} />
        {playing ? stage.pause : stage.play}
      </button>
    </div>
  );
}
