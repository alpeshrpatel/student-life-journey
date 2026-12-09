// Checks the Home hero's timing sum (src/components/hero/scene.ts) without a browser: the loop
// closes on itself, every beat moves something, nothing holds still, and both layouts share the
// still frame the server sends. See docs/plan/site/HOME_HERO.md.
import assert from "node:assert/strict";
import { test } from "node:test";
import { BEAT, LOOP, PART, PARTS, seek, STILL } from "../src/components/hero/scene.ts";

const LAYOUTS = ["desk", "phone"];
/** Every number in a frame, in order, leaving out parts hidden in both frames being compared. */
const numbers = (frame, shown) =>
  [
    ...frame.transform.filter((_, i) => shown[i]),
    ...frame.clip.filter((_, i) => shown[i]),
    ...frame.text,
  ]
    .join(" ")
    .match(/-?\d+(?:\.\d+)?/g)
    .map(Number)
    .concat(frame.opacity);
const distance = (a, b) => {
  const shown = a.opacity.map((o, i) => o > 0 || b.opacity[i] > 0);
  const x = numbers(a, shown);
  const y = numbers(b, shown);
  assert.equal(x.length, y.length, "frames have the same shape");
  return Math.max(...x.map((n, i) => Math.abs(n - y[i])));
};

test("every frame is complete and finite", () => {
  for (const layout of LAYOUTS) {
    for (let t = 0; t < LOOP; t += 0.05) {
      const frame = seek(t, layout);
      assert.equal(frame.transform.length, PARTS);
      assert.ok(!/NaN|Infinity/.test(JSON.stringify(frame)), `${layout} at ${t}`);
    }
  }
});

test("the loop is seamless: the last frame runs into the first", () => {
  for (const layout of LAYOUTS) {
    assert.ok(distance(seek(LOOP - 1e-4, layout), seek(0, layout)) < 0.05, layout);
    assert.deepEqual(seek(LOOP + 1.25, layout), seek(1.25, layout));
  }
});

test("something moves on every beat, and nothing holds still for more than half a beat", () => {
  for (const layout of LAYOUTS) {
    for (let beat = 0; beat < LOOP / BEAT; beat++) {
      const start = beat * BEAT;
      const moved = Math.max(
        ...[0.05, 0.1, 0.2, 0.3, 0.45].map((d) =>
          distance(seek(start, layout), seek(start + d, layout)),
        ),
      );
      assert.ok(moved > 0.1, `${layout} beat ${beat + 1} moves ${moved}`);
    }
    for (let t = 0; t < LOOP; t += 0.1) {
      assert.ok(
        distance(seek(t, layout), seek(t + 0.25, layout)) > 0.01,
        `${layout} holds at ${t.toFixed(1)}`,
      );
    }
  }
});

test("desktop and phone share the still frame (the door open on Boston)", () => {
  const desk = seek(STILL, "desk");
  const phone = seek(STILL, "phone");
  for (const part of [PART.cam, PART.plane, PART.group, PART.frame, PART.doorway, PART.leaf]) {
    assert.equal(phone.transform[part], desk.transform[part], `part ${part}`);
    assert.equal(phone.clip[part], desk.clip[part], `part ${part}`);
  }
  assert.equal(desk.opacity[PART.group], 1);
  // The city is folded away in the still frame, so the server can leave it out.
  for (let i = PART.lines; i < PART.group; i++) assert.equal(desk.opacity[i], 0, `part ${i}`);
});

test("only transform, opacity and clip-path change", () => {
  const frame = seek(5.3, "desk");
  assert.deepEqual(Object.keys(frame).sort(), ["clip", "opacity", "text", "transform"]);
  for (const clip of frame.clip) assert.match(clip, /^$|^(inset|polygon)\(/);
});
