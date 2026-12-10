import type { HousingOptionDto } from "@slj/contracts";
import { ArrowDown, Plus } from "lucide-react";
import { type JSX, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn.js";
import { formatMoney } from "../../lib/format.js";
import { minorToInputText } from "../../lib/money-input.js";
import {
  isOptionLimit,
  useArchiveHousingOption,
  useSaveHousingOption,
  useUpdateHousingOption,
} from "../../lib/mutations/use-save-housing-option.js";
import { useDashboard } from "../../lib/queries/use-dashboard.js";
import { useOnline } from "../../lib/offline/use-online.js";
import { useHousingOptions } from "../../lib/queries/use-housing-options.js";
import { useRelocation } from "../../lib/queries/use-relocation.js";
import { Banner } from "../../ui/banner.js";
import { Button } from "../../ui/button.js";
import { QueryBoundary } from "../../ui/query-boundary.js";
import { Skeleton } from "../../ui/skeleton.js";
import { StateBlock } from "../../ui/state-block.js";
import { useToast } from "../../ui/toast.js";
import { HousingCompare } from "./housing-compare.js";
import { HousingForm, type HousingResultPayload } from "./housing-form.js";
import { AMOUNT_FIELDS, EMPTY_FORM, type HousingFormValues } from "./housing-form-schema.js";
import { HousingResult } from "./housing-result.js";
import { Photo } from "../../ui/photo.js";
import { HousingSites } from "./housing-sites.js";
import { MoveInMoney } from "./move-in-money.js";

/** Below the two-column breakpoint the result sits under the form, so bring it into view. */
function isStacked(): boolean {
  return (
    typeof window.matchMedia === "function" && window.matchMedia("(max-width: 1023px)").matches
  );
}

type Mode = { kind: "new" } | { kind: "option"; id: string } | { kind: "compare" };

function formValuesFor(option: HousingOptionDto): HousingFormValues {
  const values: HousingFormValues = { ...EMPTY_FORM, label: option.label };
  for (const field of AMOUNT_FIELDS) {
    const minor = option.inputs[field];
    values[field] = minor === 0 ? "" : minorToInputText(minor, option.inputs.currency);
  }
  values.riskKeys = [...option.riskKeys];
  return values;
}

function payloadFor(option: HousingOptionDto): HousingResultPayload {
  return {
    request: { inputs: option.inputs, riskKeys: option.riskKeys },
    response: { evaluation: option.evaluation, explanation: null },
    assumed: [],
    label: option.label,
  };
}

/** `/housing`: type the numbers from any listing, keep up to ten places, compare up to three. */
export function HousingScreen(): JSX.Element {
  const { t, i18n } = useTranslation("housing");
  const { t: tGuides } = useTranslation("guides");
  const dashboard = useDashboard();
  const options = useHousingOptions();
  const relocation = useRelocation();
  const online = useOnline();
  const toast = useToast();
  const save = useSaveHousingOption();
  const update = useUpdateHousingOption();
  const archive = useArchiveHousingOption();
  const [mode, setMode] = useState<Mode>({ kind: "new" });
  const [result, setResult] = useState<HousingResultPayload | null>(null);
  const [limitHit, setLimitHit] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const attemptKey = useRef<string>(crypto.randomUUID());
  const locale = i18n.language;
  const resultHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (result === null || !isStacked()) return;
    resultHeading.current?.scrollIntoView({ block: "start" });
    resultHeading.current?.focus();
  }, [result]);

  useEffect(() => {
    if (!confirmRemove) return;
    const timer = setTimeout(() => {
      setConfirmRemove(false);
    }, 4_000);
    return () => {
      clearTimeout(timer);
    };
  }, [confirmRemove]);

  const saved = options.data?.options ?? [];
  const active = mode.kind === "option" ? saved.find((o) => o.id === mode.id) : undefined;

  const choose = (next: Mode) => {
    setMode(next);
    setLimitHit(false);
    setConfirmRemove(false);
    attemptKey.current = crypto.randomUUID();
    if (next.kind === "new") setResult(null);
    if (next.kind === "option") {
      const option = saved.find((o) => o.id === next.id);
      setResult(option === undefined ? null : payloadFor(option));
    }
  };

  const onSave = (payload: HousingResultPayload) => {
    setLimitHit(false);
    const label = payload.label.trim() || t("switcher.untitled", { n: saved.length + 1 });
    if (active !== undefined) {
      update.mutate(
        {
          id: active.id,
          body: { label, inputs: payload.request.inputs, riskKeys: payload.request.riskKeys },
        },
        {
          onSuccess: (option) => {
            toast.show(t("save.updated"));
            setResult(payloadFor(option));
          },
        },
      );
      return;
    }
    save.mutate(
      { label, request: payload.request, idempotencyKey: attemptKey.current },
      {
        onSuccess: (option) => {
          toast.show(t("save.saved"));
          attemptKey.current = crypto.randomUUID();
          setMode({ kind: "option", id: option.id });
          setResult(payloadFor(option));
        },
        onError: (error) => {
          if (isOptionLimit(error)) setLimitHit(true);
        },
      },
    );
  };

  const onRemove = () => {
    if (active === undefined) return;
    if (!confirmRemove) {
      setConfirmRemove(true);
      return;
    }
    archive.mutate(active.id, {
      onSuccess: () => {
        toast.show(t("save.removed"));
        choose({ kind: "new" });
      },
    });
  };

  const saving = save.isPending || update.isPending;
  const failed = (save.isError && !limitHit) || update.isError;

  return (
    <div className="flex flex-col gap-6 p-6 text-ink">
      <header className="page-in flex flex-col gap-2 border-b-2 border-rule pb-4">
        <h1 className="text-screen font-extrabold">{t("title")}</h1>
        {dashboard.data === undefined ? null : (
          <p className="max-w-2xl text-body text-ink-secondary">
            {dashboard.data.housingBudgetMinor === null
              ? t("promiseNoBudget")
              : t("promise", {
                  budget: formatMoney(
                    dashboard.data.housingBudgetMinor,
                    dashboard.data.currency,
                    locale,
                  ),
                })}
          </p>
        )}
      </header>
      <a
        href="#sites"
        className="photo-card group -mt-2 flex items-center gap-3 self-start rounded-md border border-rule bg-surface py-1 ps-1 pe-4 text-small font-bold text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Photo id="homes" sizes="64px" className="h-10 w-14 rounded-sm" />
        {tGuides("housing.jump")}
        <ArrowDown
          size={16}
          aria-hidden="true"
          className="transition-transform duration-(--duration-base) group-hover:translate-y-0.5"
        />
      </a>
      <QueryBoundary
        query={dashboard}
        skeleton={<Skeleton lines={6} />}
        errorTitle={t("error.title", { ns: "dashboard" })}
        errorMessage={t("error.body", { ns: "dashboard" })}
      >
        {(data) => (
          <>
            <nav aria-label={t("switcher.label")} className="-mx-6 overflow-x-auto px-6">
              <ul className="flex w-max gap-2 pb-1">
                {saved.map((option, index) => (
                  <li
                    key={option.id}
                    className="rise-in"
                    style={{ "--i": index } as React.CSSProperties}
                  >
                    <SwitchButton
                      pressed={mode.kind === "option" && mode.id === option.id}
                      onClick={() => {
                        choose({ kind: "option", id: option.id });
                      }}
                    >
                      {option.label} ·{" "}
                      {formatMoney(
                        option.evaluation.monthly.totalMinor,
                        option.evaluation.currency,
                        locale,
                      )}
                    </SwitchButton>
                  </li>
                ))}
                <li>
                  <SwitchButton
                    pressed={mode.kind === "compare"}
                    onClick={() => {
                      choose({ kind: "compare" });
                    }}
                  >
                    {t("switcher.compare")}
                  </SwitchButton>
                </li>
                <li>
                  <SwitchButton
                    pressed={mode.kind === "new"}
                    onClick={() => {
                      choose({ kind: "new" });
                    }}
                  >
                    <Plus size={14} aria-hidden="true" className="me-1 inline" />
                    {t("switcher.new")}
                  </SwitchButton>
                </li>
              </ul>
            </nav>
            {mode.kind === "compare" ? (
              <HousingCompare
                options={saved}
                currency={data.currency}
                housingBudgetMinor={data.housingBudgetMinor}
                locale={locale}
              />
            ) : (
              <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <HousingForm
                  key={mode.kind === "option" ? mode.id : "new"}
                  currency={data.currency}
                  budgets={{
                    housingBudgetMinor: data.housingBudgetMinor,
                    monthlyBudgetMinor: relocation.data?.monthlyBudgetMinor ?? null,
                  }}
                  {...(active === undefined ? {} : { defaultValues: formValuesFor(active) })}
                  onResult={setResult}
                />
                <section aria-label={t("title")} className="flex flex-col gap-4">
                  {result === null ? (
                    <StateBlock kind="empty" title={t("empty")} />
                  ) : (
                    <div
                      key={mode.kind === "option" ? mode.id : "new"}
                      className="page-in flex flex-col gap-4"
                    >
                      <HousingResult
                        ref={resultHeading}
                        evaluation={result.response.evaluation}
                        explanation={result.response.explanation}
                        explanationLoading={false}
                        assumed={result.assumed}
                        housingBudgetMinor={data.housingBudgetMinor}
                        locale={locale}
                      />
                      {limitHit ? (
                        <Banner tone="urgent" role="alert" title={t("save.limit")} />
                      ) : null}
                      {failed ? (
                        <Banner tone="urgent" role="alert" title={t("save.failed")} />
                      ) : null}
                      <div className="flex flex-wrap gap-3">
                        <Button
                          variant="secondary"
                          loading={saving}
                          loadingLabel={t("running")}
                          disabled={!online}
                          aria-describedby={online ? undefined : "housing-offline-hint"}
                          onClick={() => {
                            onSave(result);
                          }}
                        >
                          {t(active === undefined ? "save.save" : "save.update")}
                        </Button>
                        {active === undefined ? null : (
                          <Button
                            variant="ghost"
                            onClick={onRemove}
                            loading={archive.isPending}
                            disabled={!online}
                          >
                            {t(confirmRemove ? "save.confirmRemove" : "save.remove")}
                          </Button>
                        )}
                      </div>
                      {online ? null : (
                        <p id="housing-offline-hint" className="text-small text-ink-secondary">
                          {t("save.offline")}
                        </p>
                      )}
                    </div>
                  )}
                </section>
              </div>
            )}
            {mode.kind === "compare" ? null : (
              <MoveInMoney
                currency={data.currency}
                locale={locale}
                housingMinor={result?.response.evaluation.moveIn.totalMinor ?? 0}
              />
            )}
          </>
        )}
      </QueryBoundary>
      <HousingSites />
    </div>
  );
}

function SwitchButton(props: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
}): JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={props.pressed}
      onClick={props.onClick}
      className={cn(
        "min-h-11 whitespace-nowrap rounded-md border border-control px-4 text-control font-semibold transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-accent",
        props.pressed ? "bg-selected text-on-selected" : "bg-ground text-ink hover:bg-surface",
      )}
    >
      {props.children}
    </button>
  );
}
