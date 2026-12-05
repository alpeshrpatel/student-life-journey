import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  HousingExplanationSchema,
  IntentClassificationSchema,
  IntentSchema,
  ListingExtractionSchema,
  PlanEnhancementSchema,
} from "./index";

const task = {
  title: "Buy a SIM card",
  reason: "You land at night",
  priority: "HIGH",
  phase: "FIRST_7_DAYS",
  category: "CONNECTIVITY",
};

describe("AI task schemas", () => {
  it("AC1: every schema converts to JSON Schema", () => {
    for (const s of [
      IntentSchema,
      IntentClassificationSchema,
      PlanEnhancementSchema,
      HousingExplanationSchema,
      ListingExtractionSchema,
    ]) {
      expect(typeof z.toJSONSchema(s)).toBe("object");
    }
  });

  it("accepts one valid sample of each", () => {
    expect(IntentClassificationSchema.parse({ intent: "GENERAL", confidence: 0.4 }).intent).toBe(
      "GENERAL",
    );
    expect(
      PlanEnhancementSchema.safeParse({
        summary: "s",
        reasons: [{ templateKey: "k", reason: "r" }],
        extraTasks: [task],
      }).success,
    ).toBe(true);
    expect(HousingExplanationSchema.safeParse({ explanation: "ok", tips: ["a"] }).success).toBe(
      true,
    );
    expect(
      ListingExtractionSchema.safeParse({
        fields: [{ field: "rent", amount: 900, evidence: "$900/mo" }],
        riskSignals: [],
      }).success,
    ).toBe(true);
  });

  it("AC2: HousingExplanation drops a verdict key", () => {
    const out = HousingExplanationSchema.parse({
      explanation: "ok",
      tips: [],
      verdict: "COMPATIBLE",
    });
    expect("verdict" in out).toBe(false);
  });

  it("AC3: six extra tasks are rejected", () => {
    const extraTasks = Array.from({ length: 6 }, () => task);
    expect(PlanEnhancementSchema.safeParse({ summary: "s", reasons: [], extraTasks }).success).toBe(
      false,
    );
  });

  it("AC4: a negative amount or unknown field is rejected", () => {
    const bad = (f: object) =>
      ListingExtractionSchema.safeParse({ fields: [f], riskSignals: [] }).success;
    expect(bad({ field: "rent", amount: -5, evidence: "x" })).toBe(false);
    expect(bad({ field: "parking", amount: 5, evidence: "x" })).toBe(false);
  });

  it("AC5: an unknown intent is rejected", () => {
    expect(
      IntentClassificationSchema.safeParse({ intent: "VISA_HELP", confidence: 1 }).success,
    ).toBe(false);
    expect(
      IntentClassificationSchema.safeParse({ intent: "GENERAL", confidence: 1.5 }).success,
    ).toBe(false);
  });
});
