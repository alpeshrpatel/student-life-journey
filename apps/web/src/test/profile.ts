import type { MeResponse } from "@slj/contracts";

/** Default preferences as `GET /api/v1/me` returns them for a new user. */
export const aProfile: MeResponse["profile"] = {
  displayName: null,
  locale: "en",
  currency: "USD",
  units: "metric",
  analyticsConsent: "unset",
  contactEmail: null,
};

export const aLegal: MeResponse["legal"] = { ageConfirmed: true, needsAcceptance: false };
