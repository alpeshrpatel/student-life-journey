// What a response means for a link (S-R2-071).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { classify } from "../scripts/link-status.mjs";

const url = "https://www.example.com/a";

test("good answers and same-site redirects are ok", () => {
  assert.equal(classify({ url, status: 200 }), "ok");
  assert.equal(classify({ url, finalUrl: "https://example.com/b", status: 200 }), "ok");
});
test("a redirect to another domain has moved", () => {
  assert.equal(classify({ url, finalUrl: "https://other.net/", status: 200 }), "moved");
});
test("missing pages and dead hosts are broken", () => {
  for (const status of [404, 410, 500]) assert.equal(classify({ url, status }), "broken");
  assert.equal(classify({ url, error: "network" }), "broken");
});
test("refusals and timeouts are unknown, so no issue is opened for them", () => {
  for (const status of [401, 403, 406, 429, 999])
    assert.equal(classify({ url, status }), "unknown");
  assert.equal(classify({ url, error: "timeout" }), "unknown");
});
test("the workflow can write issues and nothing else", () => {
  const workflow = readFileSync(
    new URL("../../../.github/workflows/resource-links.yml", import.meta.url),
    "utf8",
  );
  assert.match(workflow, /issues: write/);
  assert.match(workflow, /contents: read/);
  assert.doesNotMatch(workflow, /contents: write|secrets\./);
});
