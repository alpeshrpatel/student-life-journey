import { describe, expect, it } from "vitest";
import {
  arrivalFor,
  DRAFT_KEY,
  emailIssue,
  INITIAL_STATE,
  linkPrefill,
  loadDraft,
  matchPlace,
  questionsComplete,
  routeComplete,
  type StartState,
  stateFromLink,
  toRequest,
} from "./onboarding-form.js";

describe("linkPrefill", () => {
  it("fills destination and origin from plain place names", () => {
    expect(linkPrefill("?to=Phoenix&from=Pune")).toEqual({
      destination: "Phoenix",
      origin: "Pune",
    });
    expect(linkPrefill("?to=S%C3%A3o%20Paulo")).toEqual({ destination: "São Paulo" });
  });

  it("ignores empty, long or script-like values", () => {
    expect(linkPrefill("")).toEqual({});
    expect(linkPrefill("?to=%3Cscript%3E&from=a")).toEqual({});
    expect(linkPrefill(`?to=${"x".repeat(121)}`)).toEqual({});
  });
});

describe("start flow helpers", () => {
  const legal = { termsVersion: "t1", privacyVersion: "p1" };
  const answered: StartState = {
    ...INITIAL_STATE,
    originCode: "IN",
    destCode: "CA",
    city: "Toronto",
    answers: {
      purpose: "STUDY",
      work: "STUDENT",
      companions: "SOLO",
      takeoff: "3_6_MONTHS",
      fund: "NOT_SURE",
    },
  };

  it("matches typed places to a tile country and city", () => {
    expect(matchPlace("Toronto")).toEqual({ code: "CA", city: "Toronto" });
    expect(matchPlace("toronto, ON")).toEqual({ code: "CA", city: "Toronto" });
    expect(matchPlace("Germany")).toEqual({ code: "DE", city: null });
    expect(matchPlace("Lagos")).toBeNull();
  });

  it("a deep link picks tiles where it can and keeps other places as typed", () => {
    const linked = stateFromLink("?from=Lagos&to=Toronto");
    expect(linked.otherOrigin).toBe("Lagos");
    expect(linked.destCode).toBe("CA");
    expect(linked.city).toBe("Toronto");
    expect(linked.editing).toBe("to");
    expect(stateFromLink("").editing).toBe("from");
  });

  it("estimates the arrival from the takeoff window, or uses the typed date", () => {
    expect(arrivalFor(answered, "2026-12-05")).toEqual({ date: "2027-04-19", estimated: true });
    const known: StartState = {
      ...answered,
      answers: { ...answered.answers, takeoff: "KNOWN_DATE" },
      arrivalDate: "2027-01-10",
    };
    expect(arrivalFor(known, "2026-12-05")).toEqual({ date: "2027-01-10", estimated: false });
    expect(questionsComplete({ ...known, arrivalDate: "" })).toBe(false);
  });

  it("builds the request with no budgets and the five answers", () => {
    expect(toRequest(answered, legal, "2026-12-05")).toMatchObject({
      origin: "India",
      destination: "Toronto, Canada",
      arrivalDate: "2027-04-19",
      monthlyBudgetMinor: null,
      housingBudgetMinor: null,
      acceptedTermsVersion: "t1",
      intake: {
        purpose: "STUDY",
        work: "STUDENT",
        companions: "SOLO",
        takeoff: "3_6_MONTHS",
        fund: "NOT_SURE",
        arrivalEstimated: true,
      },
    });
    expect(routeComplete(INITIAL_STATE)).toBe(false);
    expect(routeComplete(answered)).toBe(true);
  });

  it("accepts an empty or valid email only", () => {
    expect(emailIssue("")).toBeNull();
    expect(emailIssue("a@b.co")).toBeNull();
    expect(emailIssue("a@")).toBe("invalid");
  });

  it("drops a saved draft that does not parse, and unknown answers", () => {
    window.sessionStorage.setItem(DRAFT_KEY, "{not json");
    expect(loadDraft()).toBeNull();
    window.sessionStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ ...answered, answers: { purpose: "STUDY", fund: "LOTS" } }),
    );
    expect(loadDraft()?.answers).toEqual({ purpose: "STUDY" });
    window.sessionStorage.clear();
  });
});
