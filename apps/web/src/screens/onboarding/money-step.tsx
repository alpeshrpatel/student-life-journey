import type { JSX, ReactNode } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Trans, useTranslation } from "react-i18next";
import { Controller } from "react-hook-form";
import { cn } from "../../lib/cn.js";
import { Checkbox } from "../../ui/checkbox.js";
import { Field, fieldDescribedBy } from "../../ui/field.js";
import { Input } from "../../ui/input.js";
import type { OnboardingForm } from "./onboarding-form.js";

/** Opens in a new tab so the wizard keeps its answers. */
function DocLink({ href, children }: { href: string; children?: ReactNode }): JSX.Element {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-accent underline">
      {children}
    </a>
  );
}

const HOUSING_OPTIONS = [
  { value: "SEARCHING", labelKey: "money.searching" },
  { value: "SECURED", labelKey: "money.secured" },
] as const;

/** Step 2: monthly budget and housing. The housing budget shows only while searching. */
export function MoneyStep({ form }: { form: UseFormReturn<OnboardingForm> }): JSX.Element {
  const { t } = useTranslation("onboarding");
  const { register, formState, watch, control } = form;
  const { errors } = formState;
  const msg = (key: keyof OnboardingForm): string =>
    errors[key]?.message === undefined ? "" : t(errors[key].message);
  const searching = watch("housingStatus") === "SEARCHING";
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 text-title font-extrabold">{t("money.heading")}</legend>
      <Field
        label={t("money.monthlyBudget")}
        htmlFor="monthlyBudget"
        required
        error={msg("monthlyBudget")}
      >
        <Input
          id="monthlyBudget"
          inputMode="decimal"
          prefix="$"
          invalid={errors.monthlyBudget !== undefined}
          aria-describedby={fieldDescribedBy("monthlyBudget", { error: msg("monthlyBudget") })}
          {...register("monthlyBudget")}
        />
      </Field>
      <fieldset>
        <legend className="mb-1 text-meta text-ink-secondary">{t("money.housing")}</legend>
        <div className="grid grid-cols-2 rounded-md border border-control">
          {HOUSING_OPTIONS.map((option) => (
            <label
              key={option.value}
              className={cn(
                "flex min-h-11 cursor-pointer items-center justify-center px-3 text-control font-semibold has-[:checked]:bg-selected has-[:checked]:text-on-selected has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent",
              )}
            >
              <input
                type="radio"
                value={option.value}
                className="sr-only"
                {...register("housingStatus")}
              />
              {t(option.labelKey)}
            </label>
          ))}
        </div>
      </fieldset>
      {searching ? (
        <Field
          label={t("money.housingBudget")}
          htmlFor="housingBudget"
          required
          error={msg("housingBudget")}
        >
          <Input
            id="housingBudget"
            inputMode="decimal"
            prefix="$"
            invalid={errors.housingBudget !== undefined}
            aria-describedby={fieldDescribedBy("housingBudget", { error: msg("housingBudget") })}
            {...register("housingBudget")}
          />
        </Field>
      ) : null}
      <div className="flex flex-col gap-1 border-t border-control pt-4">
        <Controller
          control={control}
          name="ageConfirmed"
          render={({ field }) => (
            <Checkbox
              id="ageConfirmed"
              checked={field.value}
              onChange={field.onChange}
              label={t("age.label")}
            />
          )}
        />
        {errors.ageConfirmed !== undefined && (
          <p role="alert" className="text-small text-on-urgent">
            {t("age.error")}
          </p>
        )}
        <Controller
          control={control}
          name="analyticsConsent"
          render={({ field }) => (
            <Checkbox
              id="analyticsConsent"
              checked={field.value}
              onChange={field.onChange}
              label={t("analytics.label")}
            />
          )}
        />
        <p className="text-meta text-ink-secondary">
          <Trans
            t={t}
            i18nKey="legal.line"
            components={{
              terms: <DocLink href="/legal/terms" />,
              privacy: <DocLink href="/legal/privacy" />,
            }}
          />
        </p>
      </div>
    </fieldset>
  );
}
