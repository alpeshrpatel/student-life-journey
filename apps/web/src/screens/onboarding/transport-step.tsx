import type { JSX, ReactNode } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { Trans, useTranslation } from "react-i18next";
import { formatDate, formatMoney } from "../../lib/format.js";
import { Checkbox } from "../../ui/checkbox.js";
import { Chip, ChipGroup } from "../../ui/chip.js";
import { budgetMinor, TRANSPORT_PREFS, type OnboardingForm } from "./onboarding-form.js";

function DocLink({ href, children }: { href: string; children?: ReactNode }): JSX.Element {
  return (
    <a href={href} className="font-semibold text-accent underline">
      {children}
    </a>
  );
}

/** Step 3: how they get around, a summary of the answers, and the consent boxes. */
export function TransportStep({
  form,
  onEdit,
}: {
  form: UseFormReturn<OnboardingForm>;
  onEdit: (step: 0 | 1) => void;
}): JSX.Element {
  const { t, i18n } = useTranslation("onboarding");
  const { formState, control, watch } = form;
  const { errors } = formState;
  const v = watch();
  const locale = i18n.language;
  const money = (text: string): string =>
    formatMoney(budgetMinor(text, v.currency), v.currency, locale);
  const housing =
    v.housingStatus === "SEARCHING"
      ? t("summary.housingSearching", { budget: money(v.housingBudget) })
      : t("summary.housingSecured");
  const rows: { key: string; label: string; value: string; step: 0 | 1 }[] = [
    {
      key: "route",
      label: t("summary.route"),
      value: t("summary.routeValue", {
        origin: v.origin.trim(),
        destination: v.destination.trim(),
        date: v.arrivalDate === "" ? "" : formatDate(v.arrivalDate, locale),
      }),
      step: 0,
    },
    {
      key: "money",
      label: t("summary.money"),
      value: t("summary.moneyValue", { monthly: money(v.monthlyBudget), housing }),
      step: 1,
    },
  ];
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 text-title font-extrabold">{t("transport.heading")}</legend>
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
      <section aria-label={t("summary.heading")} className="border-t border-control pt-4">
        <h2 className="mb-2 text-small font-bold text-ink">{t("summary.heading")}</h2>
        <ul className="flex flex-col gap-3">
          {rows.map((row) => (
            <li key={row.key} className="flex items-start justify-between gap-3">
              <div>
                <p className="text-meta text-ink-secondary">{row.label}</p>
                <p className="text-body text-ink">{row.value}</p>
              </div>
              <button
                type="button"
                className="min-h-11 shrink-0 px-2 text-small font-semibold text-accent underline"
                aria-label={t("summary.editLabel", { group: row.label })}
                onClick={() => onEdit(row.step)}
              >
                {t("summary.edit")}
              </button>
            </li>
          ))}
        </ul>
      </section>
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
