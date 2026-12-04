// The saved-sites list (S-R2-068).
import assert from "node:assert/strict";
import { test } from "node:test";
import { add, clean, remove, SHORTLIST_LIMIT, toText } from "../src/scripts/shortlist-core.ts";

const known = new Set(["a", "b"]);

test("adding twice keeps one, removing takes it out", () => {
  assert.deepEqual(add(add([], "a"), "a"), ["a"]);
  assert.deepEqual(remove(["a", "b"], "a"), ["b"]);
});
test("unknown sites, repeats and bad data are dropped", () => {
  assert.deepEqual(clean('["a","gone","a",7]', known), ["a"]);
  assert.deepEqual(clean("not json", known), []);
  assert.deepEqual(clean('{"a":1}', known), []);
  assert.deepEqual(clean(null, known), []);
});
test("the list is capped", () => {
  const full = Array.from({ length: SHORTLIST_LIMIT }, (_, i) => `s${i}`);
  assert.equal(add(full, "one-more").length, SHORTLIST_LIMIT);
});
test("the copied text has one line per site", () => {
  const map = new Map([
    ["a", { name: "A", url: "https://a.example" }],
    ["b", { name: "B", url: "https://b.example" }],
  ]);
  assert.equal(toText(["a", "b"], map), "A https://a.example\nB https://b.example");
});
