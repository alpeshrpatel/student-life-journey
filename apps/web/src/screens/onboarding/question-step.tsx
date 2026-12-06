import {
  BadgeCheck,
  Briefcase,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Calculator,
  Coins,
  GraduationCap,
  HandCoins,
  Heart,
  Hourglass,
  Landmark,
  type LucideIcon,
  PauseCircle,
  PiggyBank,
  Rocket,
  Search,
  Sparkles,
  Sun,
  User,
  Users,
  UsersRound,
  Wallet,
  Zap,
  ChevronRight,
} from "lucide-react";
import { type JSX, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn.js";
import { Button } from "../../ui/button.js";
import { Field } from "../../ui/field.js";
import { Input } from "../../ui/input.js";
import { OPTIONS, QUESTIONS, type QuestionKey, type StartState } from "./onboarding-form.js";

const QUESTION_ICON: Record<QuestionKey, LucideIcon> = {
  purpose: Sparkles,
  work: Briefcase,
  companions: Users,
  takeoff: CalendarDays,
  fund: Wallet,
};

const OPTION_ICON: Record<string, LucideIcon> = {
  STUDY: GraduationCap,
  WORK: Briefcase,
  FAMILY: Users,
  BUSINESS: Rocket,
  FRESH_START: Sun,
  OFFER: BadgeCheck,
  JOB_HUNTING: Search,
  STARTING_BUSINESS: Rocket,
  STUDENT: GraduationCap,
  NOT_WORKING: PauseCircle,
  SOLO: User,
  PARTNER: Heart,
  FRIENDS: UsersRound,
  UNDER_1_MONTH: Zap,
  "1_3_MONTHS": CalendarClock,
  "3_6_MONTHS": CalendarRange,
  "6_PLUS_MONTHS": Hourglass,
  KNOWN_DATE: CalendarCheck,
  UNDER_5K: Coins,
  "5K_15K": HandCoins,
  "15K_50K": PiggyBank,
  "50K_PLUS": Landmark,
  NOT_SURE: Calculator,
};

/** One question at a time; choosing an option moves on (except "I know my date", which asks for it). */
export function QuestionStep(props: {
  state: StartState;
  index: number;
  countryName: string;
  onAnswer: (key: QuestionKey, value: string) => void;
  onDate: (date: string) => void;
  onNext: () => void;
  onBack: () => void;
}): JSX.Element {
  const { t } = useTranslation("onboarding");
  const key = QUESTIONS[props.index] ?? "purpose";
  const Icon = QUESTION_ICON[key];
  const chosen = props.state.answers[key];
  const heading = useRef<HTMLHeadingElement>(null);
  const percent = Math.round((props.index / QUESTIONS.length) * 100);
  const askDate = key === "takeoff" && chosen === "KNOWN_DATE";

  useEffect(() => {
    heading.current?.focus();
  }, [props.index]);

  return (
    <section aria-labelledby="question-title" key={key} className="page-in flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-eyebrow font-semibold uppercase tracking-[0.1em] text-accent">
          {t("questions.counter", { n: props.index + 1, total: QUESTIONS.length })}
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={t("questions.progress")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-1.5 overflow-hidden rounded-full bg-track"
      >
        <div
          className="h-full origin-left rounded-full bg-accent transition-transform duration-(--duration-slow) ease-(--ease-standard) motion-reduce:transition-none"
          style={{ transform: `scaleX(${String(Math.max(percent, 4) / 100)})` }}
        />
      </div>
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-selected text-accent">
          <Icon size={22} aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h1
            id="question-title"
            ref={heading}
            tabIndex={-1}
            className="text-screen font-extrabold tracking-tight outline-none sm:text-[2.25rem] sm:leading-tight"
          >
            {t(`questions.${key}.title`)}
          </h1>
          <p className="text-body text-ink-secondary">
            {t(`questions.${key}.hint`, { country: props.countryName })}
          </p>
        </div>
      </div>
      <ul className="flex flex-col gap-2.5" aria-labelledby="question-title">
        {OPTIONS[key].map((value, index) => {
          const OptionIcon = OPTION_ICON[value] ?? Sparkles;
          const pressed = chosen === value;
          return (
            <li key={value} className="rise-in" style={{ "--i": index } as React.CSSProperties}>
              <button
                type="button"
                aria-pressed={pressed}
                onClick={() => props.onAnswer(key, value)}
                className={cn(
                  "group flex min-h-16 w-full items-center gap-4 rounded-lg border-2 bg-ground px-4 py-3 text-start transition-[border-color,background-color,transform] duration-(--duration-fast) hover:-translate-y-px hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:hover:translate-y-0",
                  pressed ? "border-accent bg-selected" : "border-rule",
                )}
              >
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-md",
                    pressed ? "bg-accent text-on-accent" : "bg-surface text-accent",
                  )}
                >
                  <OptionIcon size={20} aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-body font-bold sm:text-lead">
                    {t(`questions.${key}.options.${value}`)}
                  </span>
                </span>
                <ChevronRight
                  size={18}
                  aria-hidden="true"
                  className="shrink-0 text-ink-tertiary transition-transform duration-(--duration-fast) group-hover:translate-x-0.5 motion-reduce:transition-none"
                />
              </button>
            </li>
          );
        })}
      </ul>
      {askDate ? (
        <div className="page-in flex flex-col gap-3 rounded-lg bg-surface p-4">
          <Field
            label={t("questions.takeoff.dateLabel", { country: props.countryName })}
            htmlFor="arrival-date"
          >
            <Input
              id="arrival-date"
              type="date"
              value={props.state.arrivalDate}
              onChange={(event) => props.onDate(event.target.value)}
            />
          </Field>
          <Button
            type="button"
            onClick={props.onNext}
            disabled={!/^\d{4}-\d{2}-\d{2}$/.test(props.state.arrivalDate)}
          >
            {t("actions.continue")}
          </Button>
        </div>
      ) : null}
      <div>
        <Button type="button" variant="secondary" onClick={props.onBack}>
          {t("actions.back")}
        </Button>
      </div>
    </section>
  );
}
