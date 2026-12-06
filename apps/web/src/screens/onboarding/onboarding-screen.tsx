import { Plane } from "lucide-react";
import {
  type FormEvent,
  type JSX,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";
import { cn } from "../../lib/cn.js";
import {
  serverIssueStage,
  useCompleteOnboarding,
} from "../../lib/mutations/use-complete-onboarding.js";
import { useConfig } from "../../lib/queries/use-config.js";
import { useMe } from "../../lib/queries/use-me.js";
import { formatDate } from "../../lib/format.js";
import { Button } from "../../ui/button.js";
import { AnswersPanel } from "./answers-panel.js";
import { MovePass, type PassFact } from "./move-pass.js";
import {
  clearDraft,
  currencyFor,
  destination,
  destinationText,
  emailIssue,
  loadDraft,
  QUESTIONS,
  type QuestionKey,
  questionsComplete,
  routeComplete,
  saveDraft,
  type Stage,
  type StartState,
  stateFromLink,
  toRequest,
} from "./onboarding-form.js";
import { QuestionStep } from "./question-step.js";
import { RouteStep } from "./route-step.js";
import { YouStep } from "./you-step.js";

const STAGES: readonly Stage[] = ["route", "questions", "you"];

const subscribeOnline = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

/** `#route`, `#q-1`…`#q-5` or `#you`, so the browser's back button walks the flow. */
const hashFor = (stage: Stage, question: number) =>
  stage === "questions" ? `#q-${String(question + 1)}` : `#${stage}`;

function fromHash(hash: string): { stage: Stage; question: number } | null {
  if (hash === "#route") return { stage: "route", question: 0 };
  if (hash === "#you") return { stage: "you", question: 0 };
  const match = /^#q-([1-5])$/.exec(hash);
  return match === null ? null : { stage: "questions", question: Number(match[1]) - 1 };
}

/** Today's calendar date where the person is, as YYYY-MM-DD. */
const localToday = () => new Date().toLocaleDateString("en-CA");

/**
 * The start flow: route (flags and photos), five quick questions, then an optional name and
 * email. A boarding pass on the side fills in as the person goes. No account is needed.
 */
export function OnboardingScreen(): JSX.Element {
  const { t, i18n } = useTranslation("onboarding");
  const { search } = useLocation();
  const [state, setState] = useState<StartState>(() => loadDraft() ?? stateFromLink(search));
  const [showErrors, setShowErrors] = useState(false);
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine);
  const complete = useCompleteOnboarding();
  const { legal } = useConfig();
  const me = useMe().data;
  const askAge = me?.legal.ageConfirmed !== true;
  const content = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  const update = useCallback((patch: Partial<StartState>) => {
    setState((current) => ({ ...current, ...patch }));
  }, []);

  const go = useCallback((stage: Stage, question = 0) => {
    window.history.pushState(window.history.state, "", hashFor(stage, question));
    setState((current) => ({ ...current, stage, question }));
  }, []);

  // Start at the saved stage; back and forward follow the hash.
  useEffect(() => {
    window.history.replaceState(window.history.state, "", hashFor(state.stage, state.question));
    const onPop = () => {
      const next = fromHash(window.location.hash);
      if (next !== null) setState((current) => ({ ...current, ...next }));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
    // Only on mount: later changes push their own hash.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the answers for a visit to the Terms or Privacy page (this tab only).
  useEffect(() => {
    saveDraft(state);
  }, [state]);

  // Move focus to the new stage's heading so screen readers hear where they are.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (state.stage === "questions") return; // QuestionStep focuses its own heading.
    const heading = content.current?.querySelector("h1");
    if (heading instanceof HTMLElement) {
      heading.tabIndex = -1;
      heading.focus();
    }
    window.scrollTo({ top: 0 });
  }, [state.stage]);

  const answer = (key: QuestionKey, value: string) => {
    const next: StartState = { ...state, answers: { ...state.answers, [key]: value } };
    setState(next);
    if (value === "KNOWN_DATE") return; // Ask for the date first.
    advanceFrom(state.question, next);
  };

  function advanceFrom(index: number, next: StartState) {
    const following = QUESTIONS[index + 1];
    if (following !== undefined && next.answers[following] === undefined) {
      go("questions", index + 1);
    } else if (questionsComplete(next)) {
      go("you");
    } else {
      const open = QUESTIONS.findIndex((key) => next.answers[key] === undefined);
      go("questions", Math.max(open, 0));
    }
  }

  const backFromQuestion = () => {
    if (state.question === 0) go("route");
    else go("questions", state.question - 1);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (state.stage === "you") send(state);
  };

  /** Sends the plan, or shows what is missing and moves focus to it. */
  function send(s: StartState) {
    const ageMissing = askAge && !s.ageConfirmed;
    if (emailIssue(s.email) !== null || ageMissing) {
      setShowErrors(true);
      window.requestAnimationFrame(() => {
        // Bring what is missing into view (the checkbox input is visually hidden, so focus alone
        // does not scroll to it), then focus it for keyboard and screen reader users.
        const missing = document.getElementById(ageMissing ? "ageConfirmed" : "you-email");
        const target = missing?.closest("label") ?? missing;
        if (typeof target?.scrollIntoView === "function") {
          target.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        missing?.focus({ preventScroll: true });
      });
      return;
    }
    complete.mutate(
      {
        body: toRequest({ ...s, ageConfirmed: s.ageConfirmed || !askAge }, legal, localToday()),
        currency: currencyFor(s, me?.profile.currency ?? "USD"),
        name: s.name,
        email: s.email,
      },
      {
        onSuccess: clearDraft,
        onError: (error) => {
          const stage = serverIssueStage(error);
          if (stage !== null && stage !== "you") go(stage);
        },
      },
    );
  }

  const skipEmail = () => {
    const next = { ...state, email: "" };
    setState(next);
    send(next);
  };

  if (complete.isPending) {
    return (
      <main
        className="flex min-h-screen flex-col items-center justify-center gap-6 bg-ground p-6 text-center text-ink"
        aria-busy="true"
      >
        <span className="flex size-16 items-center justify-center rounded-full bg-selected text-accent">
          <Plane size={30} aria-hidden="true" className="pass-dot" />
        </span>
        <p role="status" className="text-title font-extrabold">
          {t("submitting", { destination: destinationText(state) })}
        </p>
      </main>
    );
  }

  const stageIndex = STAGES.indexOf(state.stage);
  const takeoff = state.answers.takeoff;
  const facts: PassFact[] = [
    {
      label: t("pass.purpose"),
      value:
        state.answers.purpose === undefined
          ? null
          : t(`questions.purpose.options.${state.answers.purpose}`),
    },
    {
      label: t("pass.moving"),
      value:
        takeoff === undefined
          ? null
          : takeoff === "KNOWN_DATE" && state.arrivalDate !== ""
            ? formatDate(state.arrivalDate, i18n.language)
            : t(`questions.takeoff.options.${takeoff}`),
    },
    {
      label: t("pass.who"),
      value:
        state.answers.companions === undefined
          ? null
          : t(`questions.companions.options.${state.answers.companions}`),
    },
  ];
  const stepLabel = t("stageLabel", { n: stageIndex + 1 });
  const countryName = destination(state)?.name ?? destinationText(state);
  const serverRejected = complete.isError && serverIssueStage(complete.error) !== null;

  return (
    <div className="min-h-screen bg-surface text-ink">
      <header className="border-b border-rule bg-ground">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <p className="flex items-center gap-2 text-body font-extrabold tracking-tight">
            <span className="flex size-8 items-center justify-center rounded-md bg-accent text-on-accent">
              <Plane size={16} aria-hidden="true" className="rotate-45" />
            </span>
            {t("title")}
          </p>
          <ol
            className="flex items-center gap-1.5"
            aria-label={t("stageLabel", { n: stageIndex + 1 })}
          >
            {STAGES.map((stage, index) => (
              <li key={stage} className="flex items-center gap-1.5">
                <span
                  aria-current={index === stageIndex ? "step" : undefined}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-meta font-semibold transition-colors duration-(--duration-base)",
                    index === stageIndex
                      ? "bg-accent text-on-accent"
                      : index < stageIndex
                        ? "bg-selected text-on-selected"
                        : "text-ink-secondary",
                    index !== stageIndex && "hidden sm:inline",
                  )}
                >
                  {t(`stages.${stage}`)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </header>
      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
        <form noValidate onSubmit={submit} className="flex min-w-0 flex-col gap-6">
          {!online && (
            <p role="alert" className="rounded-md bg-urgent-tint p-3 text-small text-on-urgent">
              {t("errors.offline")}
            </p>
          )}
          {complete.isError && state.stage !== "you" && (
            <p role="alert" className="rounded-md bg-urgent-tint p-3 text-small text-on-urgent">
              {serverRejected ? t("errors.submitFields") : t("errors.submit")}
            </p>
          )}
          <div ref={content} key={state.stage} className="page-in flex flex-col gap-6">
            {state.stage === "route" && (
              <>
                <RouteStep state={state} update={update} />
                <div className="sticky bottom-0 -mx-4 border-t border-rule bg-surface/95 px-4 py-3 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
                  <Button
                    type="button"
                    size="lg"
                    className="w-full"
                    disabled={!routeComplete(state)}
                    onClick={() => go("questions", 0)}
                  >
                    {t("route.next")}
                  </Button>
                </div>
              </>
            )}
            {state.stage === "questions" && (
              <QuestionStep
                state={state}
                index={state.question}
                countryName={countryName}
                onAnswer={answer}
                onDate={(date) => update({ arrivalDate: date })}
                onNext={() => advanceFrom(state.question, state)}
                onBack={backFromQuestion}
              />
            )}
            {state.stage === "you" && (
              <YouStep
                state={state}
                update={update}
                askAge={askAge}
                showErrors={showErrors}
                submitting={complete.isPending}
                online={online}
                sendError={
                  complete.isError
                    ? t(serverRejected ? "errors.submitFields" : "errors.submit")
                    : ""
                }
                onSkipEmail={skipEmail}
                onBack={() => go("questions", QUESTIONS.length - 1)}
              />
            )}
          </div>
        </form>
        <div
          className={cn(
            "flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start",
            state.stage === "route" ? "order-first lg:order-none" : "",
          )}
        >
          <MovePass state={state} stepLabel={stepLabel} facts={facts} />
          {state.stage === "route" ? null : (
            <AnswersPanel state={state} onEdit={(index) => go("questions", index)} />
          )}
        </div>
      </main>
    </div>
  );
}
