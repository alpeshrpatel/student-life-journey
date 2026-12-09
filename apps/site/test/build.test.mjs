// Checks the built site (S-R2-056 AC1, AC5, AC6 and the size budgets). Run after `astro build`.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { lightTokens } from "../src/lib/tokens.ts";

const dist = fileURLToPath(new URL("../dist", import.meta.url));
const files = readdirSync(dist, { recursive: true })
  .map(String)
  .filter((name) => statSync(join(dist, name)).isFile());
const read = (name) => readFileSync(join(dist, name), "utf8");
const index = read("index.html");

const APP_HOST = new URL(process.env.PUBLIC_APP_URL || "https://slj-production.landed.workers.dev")
  .host;
const SITE_HOST = new URL(process.env.PUBLIC_SITE_URL || "https://slj-site.landed.workers.dev")
  .host;

/** What is wrong with the scripts in one page; `listed` pages may load files from this host. */
function scriptProblems(html, listed) {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs, body]) => !listed || !/\ssrc="\/(?!\/)/.test(attrs) || body.trim() !== "")
    .map(([tag]) => tag.slice(0, 120));
}

/** Local files the page asks the browser to load, by extension. */
function referenced(extension) {
  const pattern = new RegExp(`(?:href|src)="/([^"]+\\.${extension})"`, "g");
  return [...index.matchAll(pattern)].map((match) => match[1]);
}

/** Those scripts and every chunk they import, so a split bundle cannot hide from the budget. */
function scriptsWithImports() {
  const found = new Set();
  const queue = referenced("js");
  while (queue.length) {
    const name = queue.pop();
    if (found.has(name)) continue;
    found.add(name);
    const dir = name.slice(0, name.lastIndexOf("/") + 1);
    for (const [, chunk] of read(name).matchAll(/(?:from|import)\s*["']\.\/([^"']+\.js)["']/g)) {
      queue.push(dir + chunk);
    }
  }
  return [...found];
}

test("the build produces the pages and headers", () => {
  for (const name of [
    "index.html",
    "how-it-works/index.html",
    "destinations/index.html",
    "city-guides/index.html",
    "city-guides/boston/index.html",
    "pricing/index.html",
    "world-dots.svg",
    "resources/index.html",
    "404.html",
    "_headers",
    "robots.txt",
    "og-default.png",
  ]) {
    assert.ok(existsSync(join(dist, name)), `${name} is missing`);
  }
});

test("the home page has one h1 and a canonical link", () => {
  assert.equal(index.match(/<h1[\s>]/g)?.length, 1);
  assert.match(index, /<link rel="canonical" href="https:\/\/[^"]+\/"/);
});

test("HTML, CSS and JavaScript for the home page stay within 96 KB (60 → 80 → 96, 2026-12-09)", () => {
  // The hero animation's script counts with every chunk it imports (Preact included). 96 KB fits
  // both Home animations the founder asked to keep (2026-12-09): about 90 KB, 27 KB gzipped.
  const assets = ["index.html", ...referenced("css"), ...scriptsWithImports()];
  const total = assets.reduce((sum, name) => sum + statSync(join(dist, name)).size, 0);
  assert.ok(total <= 96 * 1024, `${total} bytes`);
});

test("the Latin font file stays within 100 KB", () => {
  const latin = files.filter((name) => /archivo-latin-wdth-normal.*\.woff2$/.test(name));
  assert.equal(latin.length, 1);
  assert.ok(statSync(join(dist, latin[0])).size <= 100 * 1024);
});

test("only listed pages ship a script, and only a file from this site (ADR-0031)", () => {
  const allowed = JSON.parse(readFileSync(new URL("script-pages.json", import.meta.url), "utf8"));
  const listed = new Set(allowed.map((name) => join(...name.split("/"))));
  for (const name of files.filter((file) => file.endsWith(".html"))) {
    assert.deepEqual(scriptProblems(read(name), listed.has(name)), [], name);
  }
});

test("the script rule catches what it must", () => {
  const external = '<script type="module" src="/_astro/a.js"></script>';
  assert.deepEqual(scriptProblems(external, true), []);
  assert.equal(scriptProblems(external, false).length, 1);
  assert.equal(
    scriptProblems('<script src="https://other.example/a.js"></script>', true).length,
    1,
  );
  assert.equal(scriptProblems('<script src="//other.example/a.js"></script>', true).length, 1);
  assert.equal(scriptProblems("<script>alert(1)</script>", true).length, 1);
});

test("no SVG animation elements or video, so reduced motion can stop all motion", () => {
  // SVG's own animation elements ignore the stylesheet's reduced-motion rule. The Home hero moves
  // by script and stops itself under reduced motion (components/hero).
  for (const name of files.filter((file) => /\.(html|svg)$/.test(file))) {
    assert.doesNotMatch(
      read(name),
      /<(animate|animateTransform|animateMotion|set|video)[\s>]/i,
      name,
    );
  }
});

test("what a page loads comes only from this site or the app", () => {
  for (const name of files.filter((file) => /\.(html|css|svg)$/.test(file))) {
    const text = read(name);
    const urls = [
      ...text.matchAll(/(?:src|content)="((?:https?:)?\/\/[^"]+)"/g),
      ...text.matchAll(/<link\b[^>]*href="((?:https?:)?\/\/[^"]+)"/g),
      ...text.matchAll(/url\(\s*["']?((?:https?:)?\/\/[^"')]+)/g),
      ...text.matchAll(/@import\s+["']((?:https?:)?\/\/[^"']+)/g),
    ].map((match) => match[1]);
    for (const url of urls) {
      const { host } = new URL(url, "https://relative.invalid");
      assert.ok([APP_HOST, SITE_HOST].includes(host), `${name} refers to ${host}`);
    }
  }
});

test("links to other sites appear only on the Resources page and the city guides", () => {
  for (const name of files.filter((file) => file.endsWith(".html"))) {
    const urls = [...read(name).matchAll(/<a\b[^>]*href="((?:https?:)?\/\/[^"]+)"/g)].map(
      (match) => match[1],
    );
    for (const url of urls) {
      const { host } = new URL(url, "https://relative.invalid");
      if (name === join("resources", "index.html")) continue;
      // Photo credits link to each photo's page on Wikimedia Commons (CLAUDE.md, Images).
      if (host === "commons.wikimedia.org") continue;
      // A city guide (city-guides/<city>/index.html) links to the official pages it cites, each with
      // its source and date (docs/plan/site/CITY_GUIDES.md). Links only: nothing loads from them.
      if (name.split(sep).length === 3 && name.startsWith(join("city-guides", ""))) continue;
      assert.ok([APP_HOST, SITE_HOST].includes(host), `${name} links to ${host}`);
    }
  }
});

test("the site does not contain a React runtime (the Home hero is Preact, ADR-0037)", () => {
  for (const name of files.filter((file) => /\.(html|css|js)$/.test(file))) {
    assert.doesNotMatch(read(name), /\breact(?:-dom)?\b/i, name);
  }
});

test("the design tokens reach the page as plain custom properties", () => {
  const source = readFileSync(new URL("../../web/src/styles/tokens.css", import.meta.url), "utf8");
  const css = lightTokens(source);
  assert.match(css, /^:root \{/);
  assert.match(css, /--color-ground: #f2f5f4;/);
  assert.doesNotMatch(css, /initial|@theme|data-theme/);
  assert.match(index, /--color-accent: #226a66;/);
});

test("the Latin font is preloaded and never swaps in late", () => {
  const html = read("index.html");
  assert.match(
    html,
    /<link rel="preload" href="\/_astro\/archivo-latin-wdth-normal[^"]*\.woff2" as="font"/,
  );
  const css = files
    .filter((name) => name.endsWith(".css"))
    .map(read)
    .join("");
  assert.match(css, /font-display:optional/);
  assert.doesNotMatch(css, /font-display:swap/);
});

test("each page and text the deploy smoke check looks for is in the build", () => {
  // A deploy that fails this check rolls itself back, so copy that moves must move the check too.
  const workflow = readFileSync(
    fileURLToPath(new URL("../../../.github/workflows/deploy.yml", import.meta.url)),
    "utf8",
  );
  const block = workflow.match(/checks=\(\n([\s\S]*?)\n\s*\)/);
  assert.ok(block, "deploy.yml has a checks=( ... ) list in the site smoke check");
  const checks = [...block[1].matchAll(/^\s*"(.*)"\s*$/gm)].map(([, line]) => {
    const [path, ...rest] = line.replace(/\\"/g, '"').split("|");
    return { path, text: rest.join("|") };
  });
  assert.ok(checks.length >= 2);
  for (const { path, text } of checks) {
    const page = path.endsWith("/") ? `${path.slice(1)}index.html` : path.slice(1);
    assert.ok(read(page).includes(text), `${path} contains ${text}`);
  }
});
