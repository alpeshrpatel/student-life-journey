import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { type JSX, useEffect, useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useConfig } from "../../lib/queries/use-config.js";
import { useCompleteOnboarding } from "../../lib/mutations/use-complete-onboarding.js";
import { Button } from "../../ui/button.js";
import { MoneyStep } from "./money-step.js";
import {
  type OnboardingForm,
  OnboardingFormSchema,
  STEP_FIELDS,
  toRequest,
} from "./onboarding-form.js";
import { RouteStep } from "./route-step.js";

const subscribeOnline = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

export function OnboardingScreen(): JSX.Element {
  const { t } = useTranslation("onboarding");
  const [step, setStep] = useState<0 | 1>(0);
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine);
  const complete = useCompleteOnboarding();
  const { legal } = useConfig();
  const form = useForm<OnboardingForm>({
    resolver: zodResolver(OnboardingFormSchema),
    defaultValues: {
      origin: "",
      destination: "",
      arrivalDate: "",
      arrivalTime: "",
      monthlyBudget: "",
      housingStatus: "SEARCHING",
      housingBudget: "",
      ageConfirmed: false,
      analyticsConsent: false,
    },
  });
  const { setFocus, setValue, clearErrors, watch } = form;
  const housingStatus = watch("housingStatus");

  useEffect(() => setFocus(step === 0 ? "origin" : "monthlyBudget"), [step, setFocus]);
  useEffect(() => {
    if (housingStatus === "SECURED") {
      setValue("housingBudget", "");
      clearErrors("housingBudget");
    }
  }, [housingStatus, setValue, clearErrors]);

  if (complete.isPending) {
    return (
      <main
        className="flex min-h-screen items-center justify-center bg-ground p-6 text-ink"
        aria-busy="true"
      >
        <p role="status" className="text-title font-extrabold">
          {t("submitting", { destination: form.getValues("destination").trim() })}
        </p>
      </main>
    );
  }

  const next = async () => {
    if (await form.trigger([...STEP_FIELDS[0]])) setStep(1);
  };
  const submit = form.handleSubmit((values) => complete.mutate(toRequest(values, legal)));
  const stepName = t(step === 0 ? "steps.route" : "steps.money");

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 bg-ground p-6 text-ink">
      <header className="flex flex-col gap-2">
        <h1 className="text-screen font-extrabold">{t("title")}</h1>
        <p className="text-meta text-ink-secondary">
          {t("stepIndicator", { step: step + 1, total: 2, name: stepName })}
        </p>
        <div className="h-1 bg-track" aria-hidden="true">
          <div className={step === 0 ? "h-1 w-1/2 bg-accent" : "h-1 w-full bg-accent"} />
        </div>
      </header>
      {!online && (
        <p role="alert" className="rounded-md bg-urgent-tint p-3 text-small text-on-urgent">
          {t("errors.offline")}
        </p>
      )}
      {complete.isError && (
        <p role="alert" className="rounded-md bg-urgent-tint p-3 text-small text-on-urgent">
          {t("errors.submit")}
        </p>
      )}
      <form
        noValidate
        className="flex flex-1 flex-col gap-6"
        onSubmit={(event) => {
          if (step === 0) {
            event.preventDefault();
            void next();
          } else {
            void submit(event);
          }
        }}
      >
        {step === 0 ? <RouteStep form={form} /> : <MoneyStep form={form} />}
        <div className="mt-auto flex items-center gap-3">
          {step === 1 && (
            <Button
              type="button"
              variant="icon"
              aria-label={t("actions.back")}
              onClick={() => setStep(0)}
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </Button>
          )}
          <Button type="submit" size="lg" className="flex-1" disabled={step === 1 && !online}>
            {t(step === 0 ? "actions.continue" : "actions.submit")}
          </Button>
        </div>
      </form>
    </main>
  );
}
