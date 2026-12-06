import { zodResolver } from "@hookform/resolvers/zod";
import type { MeResponse, RelocationResponse } from "@slj/contracts";
import { type JSX, useEffect, useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link, useBlocker, useSearchParams } from "react-router";
import { useSignOut } from "../../app/session.js";
import { issueHeads, useUpdateRelocation } from "../../lib/mutations/use-update-relocation.js";
import { useUpdateMe } from "../../lib/mutations/use-update-me.js";
import { useMe } from "../../lib/queries/use-me.js";
import { useRelocation } from "../../lib/queries/use-relocation.js";
import { Banner } from "../../ui/banner.js";
import { Button } from "../../ui/button.js";
import { QueryBoundary } from "../../ui/query-boundary.js";
import { Skeleton } from "../../ui/skeleton.js";
import { useToast } from "../../ui/toast.js";
import { FeedbackSection } from "./feedback-section.js";
import { PastPlans } from "./past-plans.js";
import { PrivacySection } from "./privacy-section.js";
import { AccountSection, PreferencesSection } from "./preferences-form.js";
import { RelocationForm } from "./relocation-form.js";
import { SavePlanCard } from "./save-plan-card.js";
import {
  initialValues,
  PROFILE_KEYS,
  profilePatch,
  RELOCATION_KEYS,
  relocationPatch,
  SERVER_FIELD,
  SettingsFormSchema,
  touchesPlan,
  type SettingsValues,
} from "./settings-form.js";

const subscribeOnline = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

function SettingsBody({
  relocation,
  me,
}: {
  relocation: RelocationResponse;
  me: MeResponse;
}): JSX.Element {
  const { t } = useTranslation("settings");
  const toast = useToast();
  const signOut = useSignOut();
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine);
  const updateRelocation = useUpdateRelocation();
  const updateMe = useUpdateMe();
  const [baseline, setBaseline] = useState(() => initialValues(relocation, me));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<"save" | "partial" | "server" | null>(null);
  const form = useForm<SettingsValues>({
    resolver: zodResolver(SettingsFormSchema),
    defaultValues: baseline,
  });
  const values = form.watch();
  const relPatch = relocationPatch(values, baseline);
  const profPatch = profilePatch(values, baseline);
  const dirty = relPatch !== null || profPatch !== null;
  const blocker = useBlocker(dirty && !saving);
  const [params, setParams] = useSearchParams();
  const justSaved = params.get("saved") === "1" && me.user.isGuest !== true;
  useEffect(() => {
    // Back from Google with a real account: say so once, and tidy the address.
    if (!justSaved) return;
    toast.show(t("save.done"));
    setParams({}, { replace: true });
  }, [justSaved, setParams, t, toast]);

  const onSubmit = form.handleSubmit(async (v) => {
    const rel = relocationPatch(v, baseline);
    const prof = profilePatch(v, baseline);
    if (rel === null && prof === null) return;
    setSaving(true);
    setProblem(null);
    let relocationSaved = false;
    try {
      if (rel !== null) {
        await updateRelocation.mutateAsync(rel);
        relocationSaved = true;
        setBaseline((b) => {
          const next = { ...b };
          for (const key of RELOCATION_KEYS) Object.assign(next, { [key]: v[key] });
          return next;
        });
      }
      if (prof !== null) {
        await updateMe.mutateAsync(prof);
        setBaseline((b) => {
          const next = { ...b };
          for (const key of PROFILE_KEYS) Object.assign(next, { [key]: v[key] });
          return next;
        });
      }
      toast.show(t(touchesPlan(rel) ? "toast.savedPlan" : "toast.saved"));
    } catch (error) {
      const fields = issueHeads(error)
        .map((head) => SERVER_FIELD[head])
        .filter((f): f is keyof SettingsValues => f !== undefined);
      for (const field of fields) form.setError(field, { message: "errors.server" });
      if (fields.length > 0) setProblem("server");
      else setProblem(relocationSaved ? "partial" : "save");
    } finally {
      setSaving(false);
    }
  });

  return (
    <form noValidate onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-5">
      {blocker.state === "blocked" ? (
        <Banner
          tone="urgent"
          title={t("unsaved.title")}
          action={
            <span className="flex gap-3">
              <Button variant="secondary" onClick={() => blocker.proceed()}>
                {t("unsaved.discard")}
              </Button>
              <Button variant="secondary" onClick={() => blocker.reset()}>
                {t("unsaved.keep")}
              </Button>
            </span>
          }
        />
      ) : null}
      {!online ? <Banner tone="info" role="status" title={t("offline")} /> : null}
      {problem !== null ? (
        <Banner
          tone="urgent"
          role="alert"
          title={t(
            problem === "partial"
              ? "errors.partial"
              : problem === "server"
                ? "errors.server"
                : "errors.save",
          )}
        />
      ) : null}
      <SavePlanCard isGuest={me.user.isGuest === true} />
      <fieldset disabled={!online || saving} className="flex flex-col gap-5">
        <AccountSection form={form} email={me.user.email} isGuest={me.user.isGuest === true} />
        <RelocationForm form={form} />
        <PreferencesSection form={form} savedCurrency={baseline.currency} />
      </fieldset>
      <p className="text-small text-ink-secondary">{t("planNote")}</p>
      <div className="flex flex-col gap-3 border-t border-rule pt-5">
        <Button
          type="submit"
          size="lg"
          disabled={!dirty || !online}
          loading={saving}
          loadingLabel={t("actions.saving")}
        >
          {t("actions.save")}
        </Button>
        {/* A guest who signed out would lose their plan for good, so only real accounts get it. */}
        {me.user.isGuest === true ? null : (
          <Button type="button" variant="secondary" onClick={() => void signOut()}>
            {t("actions.signOut")}
          </Button>
        )}
      </div>
      <PastPlans />
      <FeedbackSection />
      <PrivacySection isGuest={me.user.isGuest === true} />
      <footer className="flex flex-wrap items-center gap-x-4 text-meta text-ink-secondary">
        <Link
          to="/legal/privacy"
          className="inline-flex min-h-11 items-center font-semibold text-accent underline"
        >
          {t("legal.privacy")}
        </Link>
        <Link
          to="/legal/terms"
          className="inline-flex min-h-11 items-center font-semibold text-accent underline"
        >
          {t("legal.terms")}
        </Link>
        <span>{t("version", { version: import.meta.env.VITE_APP_VERSION ?? "dev" })}</span>
      </footer>
    </form>
  );
}

/** `/settings`: change the facts the plan is built on, and how things are shown. */
export function SettingsScreen(): JSX.Element {
  const { t } = useTranslation("settings");
  const relocation = useRelocation();
  const me = useMe();
  const query = {
    data:
      relocation.data !== undefined && me.data !== undefined
        ? { relocation: relocation.data, me: me.data }
        : undefined,
    isPending: relocation.isPending || me.isPending,
    isError: relocation.isError || me.isError,
    isFetching: relocation.isFetching || me.isFetching,
    refetch: () => {
      void relocation.refetch();
      void me.refetch();
    },
  };
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5 p-6 text-ink">
      <h1 className="text-screen font-extrabold">{t("title")}</h1>
      <QueryBoundary
        query={query}
        skeleton={<Skeleton lines={6} block />}
        errorTitle={t("errors.loadTitle")}
      >
        {(d) => <SettingsBody relocation={d.relocation} me={d.me} />}
      </QueryBoundary>
    </div>
  );
}
