import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import common from "./locales/en/common.json";
import dashboard from "./locales/en/dashboard.json";
import errors from "./locales/en/errors.json";
import guides from "./locales/en/guides.json";
import housing from "./locales/en/housing.json";
import legal from "./locales/en/legal.json";
import onboarding from "./locales/en/onboarding.json";
import plan from "./locales/en/plan.json";
import places from "./locales/en/places.json";
import settings from "./locales/en/settings.json";
import tasks from "./locales/en/tasks.json";

export const SUPPORTED_LOCALES = ["en"] as const;

void i18next.use(initReactI18next).init({
  lng: "en",
  fallbackLng: "en",
  defaultNS: "common",
  ns: [
    "common",
    "dashboard",
    "errors",
    "guides",
    "housing",
    "legal",
    "onboarding",
    "plan",
    "places",
    "tasks",
  ],
  resources: {
    en: {
      common,
      dashboard,
      errors,
      guides,
      housing,
      legal,
      onboarding,
      plan,
      places,
      settings,
      tasks,
    },
  },
  interpolation: { escapeValue: false },
});

export const i18n = i18next;
