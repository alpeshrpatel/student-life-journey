// Search and group filtering (S-R2-067).
import assert from "node:assert/strict";
import { test } from "node:test";
import { filterSites } from "../src/scripts/filter-core.ts";

const sites = [
  { id: "a", group: "flights", text: "Kayak Compare fares Flights" },
  { id: "b", group: "jobs", text: "Handshake Campus jobs Jobs" },
  { id: "c", group: "renting", text: "Café Rooms cheap Renting" },
];
const ids = (query, group = "") => filterSites(sites, { query, group });

test("an empty query shows everything", () => assert.deepEqual(ids(""), ["a", "b", "c"]));
test("case and accents do not matter", () => assert.deepEqual(ids("CAFE"), ["c"]));
test("every word must match", () => {
  assert.deepEqual(ids("cheap rooms"), ["c"]);
  assert.deepEqual(ids("cheap flights"), []);
});
test("the group and the query combine", () => {
  assert.deepEqual(ids("", "jobs"), ["b"]);
  assert.deepEqual(ids("fares", "jobs"), []);
});
