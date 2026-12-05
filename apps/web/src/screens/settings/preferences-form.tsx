import type { JSX } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Banner } from "../../ui/banner.js";
import { Checkbox } from "../../ui/checkbox.js";
import { Field, fieldDescribedBy } from "../../ui/field.js";
import { Input } from "../../ui/input.js";
import { SegmentedControl } from "../../ui/segmented-control.js";
import { CURRENCIES } from "../onboarding/onboarding-form.js";
import type { SettingsValues } from "./settings-form.js";

const SELECT =
  "min-h-11 w-full rounded-md border border-control bg-surface px-2.5 text-body text-ink focus:border-accent";

const SECTION = "flex flex-col gap-4 border-t border-rule pt-5";

/** Account: the name is editable; the email and sign-in method are shown, not changed. */
export function AccountSection({
  form,
  email,
  isGuest = false,
}: {
  form: UseFormReturn<SettingsValues>;
  email: string;
  /** Guests have no real email or sign-in method to show. */
  isGuest?: boolean;
}): JSX.Element {
  const { t } = useTranslation("settings");
  const { register, formState } = form;
  const { errors } = formState;
  const displayNameError =
    typeof errors.displayName?.message === "string" ? t(errors.displayName.message) : "";
  return (
    <>
      <section aria-labelledby="settings-account" className={SECTION}>
        <h2 id="settings-account" className="text-title font-extrabold">
          {t("sections.account")}
        </h2>
        <Field label={t("account.name")} htmlFor="displayName" error={displayNameError}>
          <Input
            id="displayName"
            autoComplete="name"
            invalid={errors.displayName !== undefined}
            aria-describedby={fieldDescribedBy("displayName", { error: displayNameError })}
            {...register("displayName")}
          />
        </Field>
        {isGuest ? (
          <p className="text-body text-ink-secondary">{t("account.guest")}</p>
        ) : (
          <>
            <div>
              <p className="text-meta text-ink-secondary">{t("account.email")}</p>
              <p className="text-body break-words text-ink">{email}</p>
            </div>
            <div>
              <p className="text-meta text-ink-secondary">{t("account.signIn")}</p>
              <p className="text-body text-ink">{t("account.google")}</p>
            </div>
          </>
        )}
      </section>
    </>
  );
}

/** Preferences: language, currency, units and anonymous statistics. */
export function PreferencesSection({
  form,
  savedCurrency,
}: {
  form: UseFormReturn<SettingsValues>;
  /** The currency in the profile, to add to the list and to tell when it was changed. */
  savedCurrency: string;
}): JSX.Element {
  const { t } = useTranslation("settings");
  const { register, control, watch } = form;
  const currencies: string[] = [...CURRENCIES];
  if (!currencies.includes(savedCurrency)) currencies.push(savedCurrency);
  return (
    <>
      <section aria-labelledby="settings-preferences" className={SECTION}>
        <h2 id="settings-preferences" className="text-title font-extrabold">
          {t("sections.preferences")}
        </h2>
        <Field label={t("preferences.language")} htmlFor="locale">
          <select id="locale" className={SELECT} {...register("locale")}>
            <option value="en">{t("preferences.english")}</option>
            <option value="es" disabled>
              {t("preferences.spanish")}
            </option>
            <option value="zh-Hans" disabled>
              {t("preferences.chinese")}
            </option>
          </select>
        </Field>
        <Field label={t("preferences.currency")} htmlFor="currency">
          <select id="currency" className={SELECT} {...register("currency")}>
            {currencies.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </Field>
        {watch("currency") !== savedCurrency ? (
          <Banner tone="info" title={t("preferences.currencyNotice")} />
        ) : null}
        <Controller
          control={control}
          name="units"
          render={({ field }) => (
            <SegmentedControl
              label={t("preferences.units")}
              idBase="settings-units"
              options={[
                { value: "metric", label: t("preferences.metric") },
                { value: "imperial", label: t("preferences.imperial") },
              ]}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <Controller
          control={control}
          name="analyticsConsent"
          render={({ field }) => (
            <Checkbox
              id="analyticsConsent"
              checked={field.value}
              onChange={field.onChange}
              label={t("preferences.analytics")}
            />
          )}
        />
      </section>
    </>
  );
}
