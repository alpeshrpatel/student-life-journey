import type { JSX } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Chip, ChipGroup } from "../../ui/chip.js";
import { Field, fieldDescribedBy } from "../../ui/field.js";
import { Input } from "../../ui/input.js";
import { SegmentedControl } from "../../ui/segmented-control.js";
import { CityField } from "../onboarding/city-field.js";
import { TRANSPORT_PREFS } from "../onboarding/onboarding-form.js";
import type { SettingsValues } from "./settings-form.js";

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

/** Relocation, Housing and Getting around: the answers that shape the plan. */
export function RelocationForm({ form }: { form: UseFormReturn<SettingsValues> }): JSX.Element {
  const { t } = useTranslation("settings");
  const { register, control, formState, watch } = form;
  const { errors } = formState;
  const msg = (key: keyof SettingsValues): string => {
    const m = errors[key]?.message;
    return typeof m === "string" ? t(m) : "";
  };
  const searching = watch("housingStatus") === "SEARCHING";
  const prefix = symbolOf(watch("currency"));
  const section = "flex flex-col gap-4 border-t border-rule pt-5";
  return (
    <>
      <section aria-labelledby="settings-relocation" className={section}>
        <h2 id="settings-relocation" className="text-title font-extrabold">
          {t("sections.relocation")}
        </h2>
        <Field label={t("relocation.origin")} htmlFor="origin" error={msg("origin")}>
          <Controller
            control={control}
            name="origin"
            render={({ field }) => (
              <CityField
                id="origin"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                inputRef={field.ref}
                invalid={errors.origin !== undefined}
                aria-describedby={fieldDescribedBy("origin", { error: msg("origin") })}
              />
            )}
          />
        </Field>
        <Field
          label={t("relocation.destination")}
          htmlFor="destination"
          error={msg("destination") === msg("origin") ? "" : msg("destination")}
        >
          <Controller
            control={control}
            name="destination"
            render={({ field }) => (
              <CityField
                id="destination"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                inputRef={field.ref}
                invalid={errors.destination !== undefined}
                aria-describedby={fieldDescribedBy("destination", { error: msg("destination") })}
              />
            )}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t("relocation.arrivalDate")}
            htmlFor="arrivalDate"
            error={msg("arrivalDate")}
          >
            <Input
              id="arrivalDate"
              type="date"
              invalid={errors.arrivalDate !== undefined}
              aria-describedby={fieldDescribedBy("arrivalDate", { error: msg("arrivalDate") })}
              {...register("arrivalDate")}
            />
          </Field>
          <Field
            label={t("relocation.arrivalTime")}
            htmlFor="arrivalTime"
            error={msg("arrivalTime")}
          >
            <Input
              id="arrivalTime"
              type="time"
              invalid={errors.arrivalTime !== undefined}
              aria-describedby={fieldDescribedBy("arrivalTime", { error: msg("arrivalTime") })}
              {...register("arrivalTime")}
            />
          </Field>
        </div>
        <Field
          label={t("relocation.monthlyBudget")}
          htmlFor="monthlyBudget"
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
        <Field
          label={t("relocation.homeLabel")}
          htmlFor="homeLabel"
          hint={t("relocation.homeHint")}
          error={msg("homeLabel")}
        >
          <Input
            id="homeLabel"
            autoComplete="off"
            invalid={errors.homeLabel !== undefined}
            aria-describedby={fieldDescribedBy("homeLabel", {
              hint: t("relocation.homeHint"),
              error: msg("homeLabel"),
            })}
            {...register("homeLabel")}
          />
        </Field>
      </section>

      <section aria-labelledby="settings-housing" className={section}>
        <h2 id="settings-housing" className="text-title font-extrabold">
          {t("sections.housing")}
        </h2>
        <Controller
          control={control}
          name="housingStatus"
          render={({ field }) => (
            <SegmentedControl
              label={t("housing.status")}
              idBase="settings-housing-status"
              options={[
                { value: "SEARCHING", label: t("housing.searching") },
                { value: "SECURED", label: t("housing.secured") },
              ]}
              value={field.value}
              onChange={(value) => {
                field.onChange(value);
                if (value === "SECURED") {
                  form.setValue("housingBudget", "");
                  form.clearErrors("housingBudget");
                }
              }}
            />
          )}
        />
        {searching ? (
          <Field label={t("housing.budget")} htmlFor="housingBudget" error={msg("housingBudget")}>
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
      </section>

      <section aria-labelledby="settings-transport" className={section}>
        <h2 id="settings-transport" className="text-title font-extrabold">
          {t("sections.transport")}
        </h2>
        <Controller
          control={control}
          name="transportPrefs"
          render={({ field }) => (
            <ChipGroup label={t("transport.label")}>
              {TRANSPORT_PREFS.map((pref) => (
                <Chip
                  key={pref}
                  selected={field.value.includes(pref)}
                  onToggle={() =>
                    field.onChange(
                      field.value.includes(pref)
                        ? field.value.filter((p) => p !== pref)
                        : [...field.value, pref],
                    )
                  }
                >
                  {t(`transport.options.${pref}`)}
                </Chip>
              ))}
            </ChipGroup>
          )}
        />
      </section>
    </>
  );
}
