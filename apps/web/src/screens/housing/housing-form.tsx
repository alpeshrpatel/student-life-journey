import { zodResolver } from "@hookform/resolvers/zod";
import type { EvaluateHousingRequest, EvaluateHousingResponse } from "@slj/contracts";
import { type JSX, useMemo } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useEvaluateHousing } from "../../lib/mutations/use-evaluate-housing.js";
import { Banner } from "../../ui/banner.js";
import { Button } from "../../ui/button.js";
import { Field, fieldDescribedBy } from "../../ui/field.js";
import { Input } from "../../ui/input.js";
import {
  type AmountField,
  EMPTY_FORM,
  type HousingFormValues,
  housingFormSchema,
  MONTHLY_FIELDS,
  MOVE_IN_FIELDS,
  RISK_KEYS,
  toEvaluateRequest,
} from "./housing-form-schema.js";

export interface HousingResultPayload {
  request: EvaluateHousingRequest;
  response: EvaluateHousingResponse;
  assumed: AmountField[];
  label: string;
}

export interface HousingFormProps {
  currency: string;
  defaultValues?: Partial<HousingFormValues>;
  onResult: (result: HousingResultPayload) => void;
  onPasteClick?: () => void;
  busy?: boolean;
}

export function currencySymbol(currency: string, locale: string): string {
  return (
    new Intl.NumberFormat(locale, { style: "currency", currency })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ?? currency
  );
}

/** The input side of "can I afford this place?". Numbers are computed by the server. */
export function HousingForm({
  currency,
  defaultValues,
  onResult,
  onPasteClick,
  busy = false,
}: HousingFormProps): JSX.Element {
  const { t, i18n } = useTranslation("housing");
  const locale = i18n.language;
  const schema = useMemo(() => housingFormSchema(currency, locale), [currency, locale]);
  const form = useForm<HousingFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { ...EMPTY_FORM, ...defaultValues },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const evaluate = useEvaluateHousing();
  const { register, formState, handleSubmit } = form;
  const { errors } = formState;
  const symbol = currencySymbol(currency, locale);

  const onSubmit = handleSubmit((values) => {
    const { request, assumed } = toEvaluateRequest(values, currency, locale);
    evaluate.mutate(request, {
      onSuccess: (response) => onResult({ request, response, assumed, label: values.label.trim() }),
    });
  });

  const errorFor = (field: keyof HousingFormValues): string => {
    const message = errors[field]?.message;
    return message === undefined ? "" : t(message);
  };

  const amountField = (field: AmountField, opts: { required?: boolean; hint?: string } = {}) => {
    const id = `housing-${field}`;
    const error = errorFor(field);
    return (
      <Field
        key={field}
        label={t(`field.${field}`)}
        htmlFor={id}
        required={opts.required ?? false}
        {...(opts.hint === undefined ? {} : { hint: opts.hint })}
        error={error}
      >
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          prefix={symbol}
          invalid={error !== ""}
          aria-required={opts.required === true ? true : undefined}
          aria-describedby={fieldDescribedBy(id, { hint: opts.hint, error })}
          {...register(field)}
        />
      </Field>
    );
  };

  const legend = "mb-2 text-eyebrow font-semibold uppercase text-ink-secondary";

  return (
    <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-6">
      {onPasteClick === undefined ? null : (
        <Button variant="secondary" onClick={onPasteClick}>
          {t("pasteListing")}
        </Button>
      )}

      <Field label={t("listingName")} htmlFor="housing-label" error={errorFor("label")}>
        <Input
          id="housing-label"
          type="text"
          autoComplete="off"
          placeholder={t("listingNamePlaceholder")}
          invalid={errors.label !== undefined}
          aria-describedby={fieldDescribedBy("housing-label", { error: errorFor("label") })}
          {...register("label")}
        />
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className={legend}>{t("monthlyLegend")}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {MONTHLY_FIELDS.map((field) => amountField(field, { required: field === "rent" }))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className={legend}>{t("moveInLegend")}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {MOVE_IN_FIELDS.map((field) =>
            amountField(field, field === "deposit" ? { hint: t("depositHint") } : {}),
          )}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className={legend}>{t("safetyLegend")}</legend>
        {RISK_KEYS.map((key) => (
          <label key={key} className="flex min-h-11 items-center gap-3 text-body">
            <input
              type="checkbox"
              value={key}
              className="size-5 shrink-0 accent-(--color-accent)"
              {...register("riskKeys")}
            />
            <span>{t(`risk.${key}`)}</span>
          </label>
        ))}
      </fieldset>

      {evaluate.isError ? (
        <Banner
          tone="urgent"
          role="alert"
          title={t("errors.requestTitle")}
          action={
            <Button variant="secondary" onClick={() => void onSubmit()}>
              {t("state.retry", { ns: "common" })}
            </Button>
          }
        />
      ) : null}

      <Button
        type="submit"
        size="lg"
        loading={busy || evaluate.isPending}
        loadingLabel={t("running")}
      >
        {t("run")}
      </Button>
    </form>
  );
}
