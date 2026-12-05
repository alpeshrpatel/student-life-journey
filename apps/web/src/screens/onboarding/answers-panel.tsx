import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { formatDate } from "../../lib/format.js";
import { QUESTIONS, type StartState } from "./onboarding-form.js";

/** "Your answers": each answered question with an Edit button that goes back to it. */
export function AnswersPanel(props: {
  state: StartState;
  onEdit: (index: number) => void;
}): JSX.Element | null {
  const { t, i18n } = useTranslation("onboarding");
  const answered = QUESTIONS.map((key, index) => ({
    key,
    index,
    value: props.state.answers[key],
  })).filter((row) => row.value !== undefined);
  if (answered.length === 0) return null;
  return (
    <section aria-labelledby="answers-title" className="rounded-lg bg-ground p-4 ring-1 ring-rule">
      <h2
        id="answers-title"
        className="text-eyebrow font-semibold uppercase tracking-[0.1em] text-ink-secondary"
      >
        {t("answers.title")}
      </h2>
      <ul className="mt-2 flex flex-col">
        {answered.map((row) => (
          <li
            key={row.key}
            className="pass-code-in flex items-center justify-between gap-3 border-b border-rule py-3 last:border-b-0"
          >
            <div className="flex min-w-0 flex-col">
              <span className="text-meta text-ink-secondary">
                {t(`questions.${row.key}.title`)}
              </span>
              <span className="text-body font-bold">
                {row.key === "takeoff" &&
                row.value === "KNOWN_DATE" &&
                props.state.arrivalDate !== ""
                  ? formatDate(props.state.arrivalDate, i18n.language)
                  : t(`questions.${row.key}.options.${row.value ?? ""}`)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => props.onEdit(row.index)}
              aria-label={t("answers.editLabel", { question: t(`questions.${row.key}.title`) })}
              className="min-h-11 shrink-0 px-2 text-small font-semibold text-accent underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
            >
              {t("answers.edit")}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
