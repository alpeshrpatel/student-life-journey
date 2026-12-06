import type { JSX } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Button } from "../../ui/button.js";
import { Checkbox } from "../../ui/checkbox.js";
import { Field, fieldDescribedBy } from "../../ui/field.js";
import { Input } from "../../ui/input.js";
import { SegmentedControl } from "../../ui/segmented-control.js";
import { emailIssue, type StartState } from "./onboarding-form.js";

/** Step 3: an optional name and email (no account), where they'll stay, and the age box. */
export function YouStep(props: {
  state: StartState;
  update: (patch: Partial<StartState>) => void;
  askAge: boolean;
  showErrors: boolean;
  submitting: boolean;
  online: boolean;
  /** Why the last send failed, shown next to the button so it is seen on a phone. */
  sendError: string;
  onSkipEmail: () => void;
  onBack: () => void;
}): JSX.Element {
  const { t } = useTranslation("onboarding");
  const { state, update } = props;
  const emailError =
    props.showErrors && emailIssue(state.email) !== null ? t("you.emailInvalid") : "";
  const ageError = props.showErrors && props.askAge && !state.ageConfirmed;
  return (
    <section aria-labelledby="you-title" className="page-in flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1
          id="you-title"
          className="text-screen font-extrabold tracking-tight sm:text-[2.25rem] sm:leading-tight"
        >
          {t("you.heading")}
        </h1>
        <p className="text-body text-ink-secondary">{t("you.subheading")}</p>
      </div>
      <div className="flex flex-col gap-4 rounded-lg bg-ground p-4 ring-1 ring-rule sm:p-6">
        <Field label={t("you.name")} htmlFor="you-name">
          <Input
            id="you-name"
            autoComplete="given-name"
            maxLength={60}
            value={state.name}
            placeholder={t("you.namePlaceholder")}
            onChange={(event) => update({ name: event.target.value })}
          />
        </Field>
        <Field
          label={t("you.email")}
          htmlFor="you-email"
          hint={t("you.emailHint")}
          error={emailError}
        >
          <Input
            id="you-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
            value={state.email}
            placeholder={t("you.emailPlaceholder")}
            invalid={emailError !== ""}
            aria-describedby={fieldDescribedBy("you-email", {
              hint: t("you.emailHint"),
              error: emailError,
            })}
            onChange={(event) => update({ email: event.target.value })}
          />
        </Field>
        <div className="flex flex-col gap-2">
          <SegmentedControl
            label={t("you.housing")}
            idBase="housing"
            value={state.housingStatus}
            onChange={(value) => update({ housingStatus: value })}
            options={[
              { value: "SEARCHING", label: t("you.housingSearching") },
              { value: "SECURED", label: t("you.housingSecured") },
            ]}
          />
        </div>
        <div className="flex flex-col gap-1 border-t border-rule pt-4">
          {props.askAge ? (
            <>
              <Checkbox
                id="ageConfirmed"
                checked={state.ageConfirmed}
                onChange={(checked) => update({ ageConfirmed: checked })}
                label={t("age.label")}
              />
              {ageError ? <p className="text-small text-on-urgent">{t("age.error")}</p> : null}
            </>
          ) : null}
          <Checkbox
            id="analyticsConsent"
            checked={state.analyticsConsent}
            onChange={(checked) => update({ analyticsConsent: checked })}
            label={t("analytics.label")}
          />
          <p className="pt-1 text-meta text-ink-secondary">
            <Trans
              t={t}
              i18nKey="legal.line"
              components={{
                terms: <Link to="/legal/terms" className="font-semibold text-accent underline" />,
                privacy: (
                  <Link to="/legal/privacy" className="font-semibold text-accent underline" />
                ),
              }}
            />
          </p>
        </div>
        {ageError || emailError !== "" || props.sendError !== "" ? (
          <p role="alert" className="rounded-md bg-urgent-tint p-3 text-small text-on-urgent">
            {props.sendError !== ""
              ? props.sendError
              : ageError
                ? t("you.fixAge")
                : t("you.fixEmail")}
          </p>
        ) : null}
        <div className="flex flex-col gap-2">
          <Button
            type="submit"
            size="lg"
            loading={props.submitting}
            loadingLabel={t("you.building")}
            disabled={!props.online}
          >
            {t("you.submit")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={!props.online || props.submitting}
            onClick={props.onSkipEmail}
          >
            {t("you.skipEmail")}
          </Button>
        </div>
      </div>
      <div>
        <Button type="button" variant="secondary" onClick={props.onBack}>
          {t("actions.back")}
        </Button>
      </div>
    </section>
  );
}
