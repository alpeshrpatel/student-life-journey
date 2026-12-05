import type { JSX } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Field, fieldDescribedBy } from "../../ui/field.js";
import { Input } from "../../ui/input.js";
import { SegmentedControl } from "../../ui/segmented-control.js";
import { CURRENCIES, type OnboardingForm } from "./onboarding-form.js";

function symbolOf(currency: string): string {
  const part = new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  })
    .formatToParts(0)
    .find((p) => p.type === "currency");
  return part?.value ?? currency;
}

/** Step 2: currency, monthly budget and housing. The housing budget shows only while searching. */
export function MoneyStep({
  form,
  profileCurrency,
}: {
  form: UseFormReturn<OnboardingForm>;
  profileCurrency: string;
}): JSX.Element {
  const { t } = useTranslation("onboarding");
  const { register, formState, watch, control } = form;
  const { errors } = formState;
  const msg = (key: keyof OnboardingForm): string =>
    errors[key]?.message === undefined ? "" : t(errors[key].message);
  const searching = watch("housingStatus") === "SEARCHING";
  const currency = watch("currency");
  const prefix = symbolOf(currency);
  const currencies: string[] = [...CURRENCIES];
  if (!currencies.includes(profileCurrency)) currencies.push(profileCurrency);
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 text-title font-extrabold">{t("money.heading")}</legend>
      <Field label={t("money.currency")} htmlFor="currency">
        <select
          id="currency"
          className="min-h-11 w-full rounded-md border border-control bg-surface px-2.5 text-body text-ink focus:border-accent"
          {...register("currency")}
        >
          {currencies.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </Field>
      <Field
        label={t("money.monthlyBudget")}
        htmlFor="monthlyBudget"
        required
        error={msg("monthlyBudget")}
      >
        <Input
          id="monthlyBudget"
          inputMode="decimal"
          prefix={prefix}
          invalid={errors.monthlyBudget !== undefined}
          aria-describedby={fieldDescribedBy("monthlyBudget", { error: msg("monthlyBudget") })}
          {...register("monthlyBudget")}
        />
      </Field>
      <Controller
        control={control}
        name="housingStatus"
        render={({ field }) => (
          <SegmentedControl
            label={t("money.housing")}
            idBase="housing-status"
            options={[
              { value: "SEARCHING", label: t("money.searching") },
              { value: "SECURED", label: t("money.secured") },
            ]}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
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
            prefix={prefix}
            invalid={errors.housingBudget !== undefined}
            aria-describedby={fieldDescribedBy("housingBudget", { error: msg("housingBudget") })}
            {...register("housingBudget")}
          />
        </Field>
      ) : null}
    </fieldset>
  );
}
