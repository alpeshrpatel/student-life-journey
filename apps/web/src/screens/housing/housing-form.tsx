import { zodResolver } from "@hookform/resolvers/zod";
import type { EvaluateHousingRequest, EvaluateHousingResponse } from "@slj/contracts";
import { type JSX, useMemo, useRef } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { evaluateLocally, type HousingBudgets, sameJson } from "../../lib/local-housing.js";
import { useEvaluateHousing } from "../../lib/mutations/use-evaluate-housing.js";
import { useOnline } from "../../lib/offline/use-online.js";
import { reportWarning } from "../../lib/report-error.js";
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
  /** The budgets from the cached dashboard and relocation answers. */
  budgets: HousingBudgets;
  defaultValues?: Partial<HousingFormValues>;
  onResult: (result: HousingResultPayload) => void;
  onPasteClick?: () => void;
}

export function currencySymbol(currency: string, locale: string): string {
  return (
    new Intl.NumberFormat(locale, { style: "currency", currency })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ?? currency
  );
}

/**
 * The input side of "can I afford this place?". The numbers are computed on the device, so they
 * appear at once and offline; when online the server double-checks them in the background.
 */
export function HousingForm({
  currency,
  budgets,
  defaultValues,
  onResult,
  onPasteClick,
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
  const verify = useEvaluateHousing();
  const online = useOnline();
  const latestRun = useRef(0);
  const { register, formState, handleSubmit } = form;
  const { errors } = formState;
  const symbol = currencySymbol(currency, locale);

  const onSubmit = handleSubmit((values) => {
    const { request, assumed } = toEvaluateRequest(values, currency, locale);
    const label = values.label.trim();
    const local = evaluateLocally(request, budgets);
    onResult({ request, response: { evaluation: local, explanation: null }, assumed, label });
    if (!online) return;
    latestRun.current += 1;
    const run = latestRun.current;
    verify.mutate(request, {
      onSuccess: (response) => {
        if (run !== latestRun.current || sameJson(local, response.evaluation)) return;
        // The cached budgets were stale (or the two sides drifted): the server's answer wins.
        reportWarning("Housing result differed from the server", "housing_parity_mismatch");
        onResult({ request, response, assumed, label });
      },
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

      <Button type="submit" size="lg">
        {t("run")}
      </Button>
    </form>
  );
}
