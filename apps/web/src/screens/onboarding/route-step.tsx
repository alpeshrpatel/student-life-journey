import type { JSX } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Field, fieldDescribedBy } from "../../ui/field.js";
import { Input } from "../../ui/input.js";
import { CityField } from "./city-field.js";
import type { OnboardingForm } from "./onboarding-form.js";

/** Step 1: where from, where to, when. */
export function RouteStep({ form }: { form: UseFormReturn<OnboardingForm> }): JSX.Element {
  const { t } = useTranslation("onboarding");
  const { register, formState, control } = form;
  const { errors } = formState;
  const msg = (key: keyof OnboardingForm): string =>
    errors[key]?.message === undefined ? "" : t(errors[key].message);
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 text-title font-extrabold">{t("route.heading")}</legend>
      <Field label={t("route.origin")} htmlFor="origin" required error={msg("origin")}>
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
              placeholder={t("route.originPlaceholder")}
              invalid={errors.origin !== undefined}
              aria-describedby={fieldDescribedBy("origin", { error: msg("origin") })}
            />
          )}
        />
      </Field>
      <Field
        label={t("route.destination")}
        htmlFor="destination"
        required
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
              placeholder={t("route.destinationPlaceholder")}
              invalid={errors.destination !== undefined}
              aria-describedby={fieldDescribedBy("destination", { error: msg("destination") })}
            />
          )}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label={t("route.arrivalDate")}
          htmlFor="arrivalDate"
          required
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
          label={t("route.arrivalTime")}
          htmlFor="arrivalTime"
          hint={t("route.arrivalTimeHint")}
          error={msg("arrivalTime")}
        >
          <Input
            id="arrivalTime"
            type="time"
            invalid={errors.arrivalTime !== undefined}
            aria-describedby={fieldDescribedBy("arrivalTime", {
              hint: t("route.arrivalTimeHint"),
              error: msg("arrivalTime"),
            })}
            {...register("arrivalTime")}
          />
        </Field>
      </div>
    </fieldset>
  );
}
