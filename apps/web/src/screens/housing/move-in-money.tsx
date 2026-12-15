import {
  DEFAULT_BUFFER_PCT,
  MOVE_IN_MONEY_LINES,
  moveInMoney,
  type MoveInMoneyLine,
} from "@slj/domain";
import { type JSX, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn.js";
import { formatMoney } from "../../lib/format.js";
import { parseMoneyInput } from "../../lib/money-input.js";
import { Field } from "../../ui/field.js";
import { Input } from "../../ui/input.js";
import { currencySymbol } from "./housing-form.js";

export interface MoveInMoneyProps {
  currency: string;
  locale: string;
  /** Move-in cash of the listing being looked at, 0 when there is none. */
  housingMinor: number;
}

const TONE: Record<string, string> = {
  COMFORTABLE: "border-accent text-ink",
  TIGHT: "border-ink text-ink",
  SHORT: "border-urgent text-on-urgent bg-urgent-tint",
};

/** "Cash you need before day 30": the listing's move-in cash plus editable one-off lines. Nothing is saved. */
export function MoveInMoney({ currency, locale, housingMinor }: MoveInMoneyProps): JSX.Element {
  const { t } = useTranslation("housing");
  const [text, setText] = useState<Partial<Record<MoveInMoneyLine | "available", string>>>({});

  const result = useMemo(() => {
    const lines = Object.fromEntries(
      MOVE_IN_MONEY_LINES.map((key) => [
        key,
        parseMoneyInput(text[key] ?? "", currency, locale) ?? 0,
      ]),
    ) as Record<MoveInMoneyLine, number>;
    return moveInMoney({
      housingMinor,
      lines,
      bufferPct: DEFAULT_BUFFER_PCT,
      availableMinor: parseMoneyInput(text.available ?? "", currency, locale),
    });
  }, [text, currency, locale, housingMinor]);

  const symbol = currencySymbol(currency, locale);
  const money = (minor: number) => formatMoney(minor, currency, locale);
  const input = (key: MoveInMoneyLine | "available") => (
    <Field key={key} label={t(`moveInMoney.line.${key}`)} htmlFor={`mim-${key}`}>
      <Input
        id={`mim-${key}`}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        prefix={symbol}
        value={text[key] ?? ""}
        onChange={(event) => {
          setText((prev) => ({ ...prev, [key]: event.target.value }));
        }}
      />
    </Field>
  );

  return (
    <section
      aria-labelledby="mim-title"
      className="rise-in flex flex-col gap-4 border-t-2 border-rule pt-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="mim-title" className="text-title font-extrabold">
          {t("moveInMoney.title")}
        </h2>
        <p className="max-w-2xl text-body text-ink-secondary">{t("moveInMoney.intro")}</p>
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid gap-4 sm:grid-cols-2">
          {MOVE_IN_MONEY_LINES.map((key) => input(key))}
          {input("available")}
        </div>
        <div className="flex flex-col gap-1" aria-live="polite">
          <dl className="flex flex-col gap-1">
            <Row label={t("moveInMoney.housing")} value={money(housingMinor)} />
            <Row label={t("moveInMoney.subtotal")} value={money(result.subtotalMinor)} />
            <Row
              label={t("moveInMoney.buffer", { pct: DEFAULT_BUFFER_PCT })}
              value={money(result.bufferMinor)}
            />
            <div className="flex items-baseline justify-between gap-3 border-t-2 border-rule pt-3">
              <dt className="text-body font-bold">{t("moveInMoney.total")}</dt>
              <dd
                key={result.totalMinor}
                className="page-in text-figure font-extrabold tabular-nums"
              >
                {money(result.totalMinor)}
              </dd>
            </div>
          </dl>
          {result.verdict === "UNKNOWN" ? (
            <p className="pt-2 text-small text-ink-secondary">{t("moveInMoney.UNKNOWN")}</p>
          ) : (
            <p
              className={cn(
                "mt-2 border-s-4 px-3 py-2 text-small font-semibold",
                TONE[result.verdict],
              )}
            >
              {t(`moveInMoney.${result.verdict}`, {
                short: money(result.shortByMinor ?? 0),
              })}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-rule py-2 text-small">
      <dt className="text-ink-secondary">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
