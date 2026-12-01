import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { invalidate, queryKeys } from "./query-keys.js";

function seeded(): QueryClient {
  const client = new QueryClient();
  const keys = [
    queryKeys.tasks("OPEN"),
    queryKeys.tasks(),
    queryKeys.dashboard,
    queryKeys.plan,
    queryKeys.housingOptions,
    queryKeys.me,
  ];
  for (const key of keys) client.setQueryData(key, { seeded: true });
  return client;
}

const isInvalid = (client: QueryClient, key: readonly unknown[]) =>
  client.getQueryState(key)?.isInvalidated ?? false;

describe("query keys", () => {
  it("AC1: taskChanged invalidates tasks, dashboard and plan only", async () => {
    const client = seeded();
    await invalidate(client, "taskChanged");
    expect(isInvalid(client, queryKeys.tasks("OPEN"))).toBe(true);
    expect(isInvalid(client, queryKeys.tasks())).toBe(true);
    expect(isInvalid(client, queryKeys.dashboard)).toBe(true);
    expect(isInvalid(client, queryKeys.plan)).toBe(true);
    expect(isInvalid(client, queryKeys.housingOptions)).toBe(false);
    expect(isInvalid(client, queryKeys.me)).toBe(false);
  });

  it("keys are stable arrays", () => {
    expect(queryKeys.tasks()).toEqual(["tasks", "ALL"]);
    expect(queryKeys.tasks("DONE")).toEqual(["tasks", "DONE"]);
    expect(queryKeys.essentialPlaces("GROCERY")).toEqual(["places", "essential", "GROCERY"]);
    expect(queryKeys.autocomplete("pho")).toEqual(queryKeys.autocomplete("pho"));
    expect(queryKeys.housingOptions).toEqual(["housing", "options"]);
  });
});
