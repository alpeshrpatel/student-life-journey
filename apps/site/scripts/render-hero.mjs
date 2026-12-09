/**
 * Renders the Home hero for review: one frame per beat (desktop 16:9 and phone 9:16) and, with
 * `video`, a 1920 × 1080 60 fps MP4 (3 subframes a frame blended by ffmpeg tmix, plus a soundtrack
 * made with OfflineAudioContext). Run by hand against a served build:
 *
 *   pnpm build && npx wrangler dev --port 8788   (or any static server on dist/)
 *   node scripts/render-hero.mjs frames http://localhost:8788 out/
 *   node scripts/render-hero.mjs video http://localhost:8788 out/
 *
 * The page stops its loop on an exact time when it gets a `hero-seek` event (pin-to-porch.tsx).
 * Uses the Playwright that is installed with the site, and ffmpeg from the PATH.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const [mode = "frames", base = "http://localhost:8788", out = "hero-render"] =
  process.argv.slice(2);
const LOOP = 12;
const BEATS = 24;
mkdirSync(out, { recursive: true });

async function open(browser, viewport, scale = 1) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForSelector("[data-hero-root] .p2p[data-ready] .p2p__win img", {
    state: "attached",
  });
  // The animation is the second section (the flight card opens Home): bring it to the top.
  await page.evaluate(() => {
    const section = document.querySelector(".home-hero");
    const header = document.querySelector(".header")?.getBoundingClientRect().height ?? 0;
    window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY - header);
  });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.race([
      Promise.all(
        [...document.querySelectorAll(".p2p img")].map((img) => img.decode().catch(() => {})),
      ),
      new Promise((r) => setTimeout(r, 4000)),
    ]);
  });
  return page;
}
const seek = (page, t) =>
  page.evaluate(
    (time) =>
      new Promise((done) => {
        document
          .querySelector(".p2p")
          .dispatchEvent(new CustomEvent("hero-seek", { detail: time }));
        requestAnimationFrame(() => requestAnimationFrame(done));
      }),
    t,
  );

const browser = await chromium.launch(
  process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {},
);
if (mode === "frames") {
  for (const [name, viewport] of [
    ["desk", { width: 1600, height: 900 }],
    ["phone", { width: 405, height: 720 }],
  ]) {
    const page = await open(browser, viewport);
    for (let beat = 1; beat <= BEATS; beat++) {
      await seek(page, (beat - 1) * 0.5 + 0.32);
      await page.screenshot({
        path: join(out, `${name}-beat-${String(beat).padStart(2, "0")}.png`),
      });
    }
    await page.close();
  }
} else {
  const FPS = 60;
  const SUB = 3;
  const dir = join(out, "subframes");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const page = await open(browser, { width: 1920, height: 1080 });
  const total = LOOP * FPS * SUB;
  for (let i = 0; i < total; i++) {
    await seek(page, i / (FPS * SUB));
    await page.screenshot({
      path: join(dir, `${String(i).padStart(5, "0")}.jpg`),
      type: "jpeg",
      quality: 92,
    });
  }
  // Soundtrack, for the MP4 only: a soft kick on every beat, a riser into the last bar, a hit on
  // each scene change (bars 2 to 6 and the lockup).
  const wav = await page.evaluate(async (loop) => {
    const rate = 48000;
    const ctx = new OfflineAudioContext(2, rate * loop, rate);
    const master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    const kick = (at, level = 0.5) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(110, at);
      osc.frequency.exponentialRampToValueAtTime(42, at + 0.16);
      gain.gain.setValueAtTime(level, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.28);
      osc.connect(gain).connect(master);
      osc.start(at);
      osc.stop(at + 0.3);
    };
    const noise = ctx.createBuffer(1, rate * 2, rate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const hit = (at) => {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 1800;
      band.Q.value = 0.7;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.35, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.45);
      src.connect(band).connect(gain).connect(master);
      src.start(at);
      src.stop(at + 0.5);
      const tone = ctx.createOscillator();
      const toneGain = ctx.createGain();
      tone.type = "triangle";
      tone.frequency.value = 392;
      toneGain.gain.setValueAtTime(0.12, at);
      toneGain.gain.exponentialRampToValueAtTime(0.001, at + 0.6);
      tone.connect(toneGain).connect(master);
      tone.start(at);
      tone.stop(at + 0.65);
    };
    for (let beat = 0; beat < 24; beat++) kick(beat * 0.5, beat % 4 === 0 ? 0.6 : 0.4);
    for (const at of [2, 4, 6, 8, 10, 11]) hit(at);
    // Riser: filtered noise sweeping up through bar 5 into bar 6.
    const riser = ctx.createBufferSource();
    riser.buffer = noise;
    riser.loop = true;
    const sweep = ctx.createBiquadFilter();
    sweep.type = "bandpass";
    sweep.Q.value = 2;
    sweep.frequency.setValueAtTime(300, 8);
    sweep.frequency.exponentialRampToValueAtTime(6000, 10);
    const riseGain = ctx.createGain();
    riseGain.gain.setValueAtTime(0.0001, 8);
    riseGain.gain.exponentialRampToValueAtTime(0.18, 9.95);
    riseGain.gain.setValueAtTime(0.0001, 10);
    riser.connect(sweep).connect(riseGain).connect(master);
    riser.start(8);
    riser.stop(10);
    const buffer = await ctx.startRendering();
    // 16-bit PCM WAV, base64.
    const frames = buffer.length;
    const bytes = new DataView(new ArrayBuffer(44 + frames * 4));
    const text = (at, s) => [...s].forEach((c, i) => bytes.setUint8(at + i, c.charCodeAt(0)));
    text(0, "RIFF");
    bytes.setUint32(4, 36 + frames * 4, true);
    text(8, "WAVEfmt ");
    bytes.setUint32(16, 16, true);
    bytes.setUint16(20, 1, true);
    bytes.setUint16(22, 2, true);
    bytes.setUint32(24, rate, true);
    bytes.setUint32(28, rate * 4, true);
    bytes.setUint16(32, 4, true);
    bytes.setUint16(34, 16, true);
    text(36, "data");
    bytes.setUint32(40, frames * 4, true);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);
    for (let i = 0; i < frames; i++) {
      bytes.setInt16(44 + i * 4, Math.max(-1, Math.min(1, left[i])) * 0x7fff, true);
      bytes.setInt16(46 + i * 4, Math.max(-1, Math.min(1, right[i])) * 0x7fff, true);
    }
    let binary = "";
    const u8 = new Uint8Array(bytes.buffer);
    for (let i = 0; i < u8.length; i += 0x8000)
      binary += String.fromCharCode(...u8.subarray(i, i + 0x8000));
    return btoa(binary);
  }, LOOP);
  writeFileSync(join(out, "soundtrack.wav"), Buffer.from(wav, "base64"));
  execFileSync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-framerate",
    String(FPS * SUB),
    "-i",
    join(dir, "%05d.jpg"),
    "-i",
    join(out, "soundtrack.wav"),
    "-vf",
    `tmix=frames=${SUB}:weights=1 1 1,select='not(mod(n\\,${SUB}))',setpts=N/${FPS}/TB`,
    "-r",
    String(FPS),
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-crf",
    "20",
    "-preset",
    "slow",
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-shortest",
    "-movflags",
    "+faststart",
    join(out, "pin-to-porch-1080p60.mp4"),
  ]);
}
await browser.close();
