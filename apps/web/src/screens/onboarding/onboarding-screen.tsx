import { ApiClientError } from "@slj/api-client";
import { zodResolver } from "@hookform/resolvers/zod";
import type { MeResponse } from "@slj/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { type JSX, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { type FieldPath, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useCompleteOnboarding } from "../../lib/mutations/use-complete-onboarding.js";
import { useConfig } from "../../lib/queries/use-config.js";
import { queryKeys } from "../../lib/query-keys.js";
import { Button } from "../../ui/button.js";
import { MoneyStep } from "./money-step.js";
import {
  clearDraft,
  DEFAULT_VALUES,
  loadDraft,
  type OnboardingForm,
  OnboardingFormSchema,
  saveDraft,
  STEP_FIELDS,
  stepOf,
  toRequest,
} from "./onboarding-form.js";
import { RouteStep } from "./route-step.js";
import { TransportStep } from "./transport-step.js";

type Step = 0 | 1 | 2;
const STEP_KEYS = ["steps.route", "steps.money", "steps.transport"] as const;
const FIRST_FIELD: FieldPath<OnboardingForm>[] = ["origin", "currency", "transportPrefs"];

const subscribeOnline = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

const stepFromHash = (): Step | null => {
  const match = /^#step-([123])$/.exec(window.location.hash);
  return match === null ? null : ((Number(match[1]) - 1) as Step);
};

/** Issue paths in a 422 body, mapped from the API's field names to the form's. */
const SERVER_FIELD: Record<string, FieldPath<OnboardingForm>> = {
  origin: "origin",
  destination: "destination",
  arrivalDate: "arrivalDate",
  arrivalTime: "arrivalTime",
  monthlyBudgetMinor: "monthlyBudget",
  housingBudgetMinor: "housingBudget",
  housingStatus: "housingStatus",
  transportPrefs: "transportPrefs",
};

function serverIssueFields(error: unknown): FieldPath<OnboardingForm>[] {
  if (!(error instanceof ApiClientError) || error.status !== 422) return [];
  const issues = (error.details as { issues?: { path?: unknown }[] } | undefined)?.issues ?? [];
  const fields: FieldPath<OnboardingForm>[] = [];
  for (const issue of issues) {
    const head = Array.isArray(issue.path) ? String(issue.path[0] ?? "") : "";
    const field = SERVER_FIELD[head];
    if (field !== undefined) fields.push(field);
  }
  return fields;
}

export function OnboardingScreen(): JSX.Element {
  const { t } = useTranslation("onboarding");
  const queryClient = useQueryClient();
  const draft = useRef(loadDraft());
  const [step, setStepState] = useState<Step>(draft.current?.step ?? 0);
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine);
  const complete = useCompleteOnboarding();
  const { legal } = useConfig();
  const profileCurrency =
    queryClient.getQueryData<MeResponse>(queryKeys.me)?.profile.currency ?? "USD";
  const form = useForm<OnboardingForm>({
    resolver: zodResolver(OnboardingFormSchema),
    defaultValues: draft.current?.values ?? { ...DEFAULT_VALUES, currency: profileCurrency },
  });
  const { setFocus, setValue, clearErrors, watch, setError } = form;
  const housingStatus = watch("housingStatus");
  const stepRef = useRef(step);
  stepRef.current = step;

  const goTo = useCallback((next: Step) => {
    window.history.pushState(window.history.state, "", `#step-${String(next + 1)}`);
    setStepState(next);
  }, []);

  // The hash is `#step-n`; the browser's back and forward buttons walk the steps.
  useEffect(() => {
    window.history.replaceState(window.history.state, "", `#step-${String(stepRef.current + 1)}`);
    const onPop = () => setStepState(stepFromHash() ?? 0);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Keep the answers for a visit to the Terms or Privacy page.
  useEffect(() => {
    const sub = watch((values) => {
      saveDraft({
        step: stepRef.current,
        values: { ...DEFAULT_VALUES, ...values },
      });
    });
    return () => sub.unsubscribe();
  }, [watch]);
  useEffect(() => {
    saveDraft({ step, values: { ...DEFAULT_VALUES, ...form.getValues() } });
  }, [step, form]);

  useEffect(() => {
    const field = FIRST_FIELD[step];
    if (field !== undefined) setFocus(field);
  }, [step, setFocus]);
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
    if (step < 2 && (await form.trigger([...STEP_FIELDS[step]]))) goTo((step + 1) as Step);
  };
  const submit = form.handleSubmit(
    (values) =>
      complete.mutate(
        { body: toRequest(values, legal), currency: values.currency },
        {
          onSuccess: clearDraft,
          onError: (error) => {
            const fields = serverIssueFields(error);
            const first = fields[0];
            if (first === undefined) return;
            for (const field of fields) setError(field, { message: "errors.submitFields" });
            setStepState(stepOf(first));
          },
        },
      ),
    (errors) => {
      const first = Object.keys(errors)[0];
      if (first !== undefined && stepOf(first) !== step) goTo(stepOf(first));
    },
  );
  const stepName = t(STEP_KEYS[step]);
  const percent = Math.round(((step + 1) / 3) * 100);
  const serverRejected = complete.isError && serverIssueFields(complete.error).length > 0;

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 bg-ground p-6 text-ink">
      <header className="flex flex-col gap-2">
        <h1 className="text-screen font-extrabold">{t("title")}</h1>
        <p className="text-meta text-ink-secondary">
          {t("stepIndicator", { step: step + 1, total: 3, name: stepName })}
        </p>
        <div
          role="progressbar"
          aria-label={t("progress")}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-[3px] bg-track"
        >
          <div
            className="h-[3px] bg-accent transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${String(percent)}%` }}
          />
        </div>
      </header>
      {!online && (
        <p role="alert" className="rounded-md bg-urgent-tint p-3 text-small text-on-urgent">
          {t("errors.offline")}
        </p>
      )}
      {complete.isError && (
        <p role="alert" className="rounded-md bg-urgent-tint p-3 text-small text-on-urgent">
          {serverRejected ? t("errors.submitFields") : t("errors.submit")}
        </p>
      )}
      <form
        noValidate
        className="flex flex-1 flex-col gap-6"
        onSubmit={(event) => {
          if (step < 2) {
            event.preventDefault();
            void next();
          } else {
            void submit(event);
          }
        }}
      >
        {step === 0 && <RouteStep form={form} />}
        {step === 1 && <MoneyStep form={form} profileCurrency={profileCurrency} />}
        {step === 2 && <TransportStep form={form} onEdit={goTo} />}
        <div className="mt-auto flex items-center gap-3">
          {step > 0 && (
            <Button
              type="button"
              variant="icon"
              aria-label={t("actions.back")}
              onClick={() => goTo((step - 1) as Step)}
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </Button>
          )}
          <Button type="submit" size="lg" className="flex-1" disabled={step === 2 && !online}>
            {t(step < 2 ? "actions.continue" : "actions.submit")}
          </Button>
        </div>
      </form>
    </main>
  );
}
