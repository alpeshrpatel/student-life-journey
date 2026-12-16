import {
  type GuideCountry,
  type RuleAudience,
  type RuleChange,
  ruleChangesFor,
  visaGuideFor,
} from "@slj/domain";
import { CalendarClock, Gavel, ShieldCheck } from "lucide-react";
import { type JSX, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn.js";
import { formatDate } from "../../lib/format.js";
import { stagger } from "../../lib/stagger.js";
import type { PhotoId } from "../../content/photos.js";
import { Chip, ChipGroup } from "../../ui/chip.js";
import { Photo, PhotoCredits } from "../../ui/photo.js";
import { Skeleton } from "../../ui/skeleton.js";
import {
  CountryPicker,
  countryName,
  GuideHero,
  NotAdvice,
  OfficialLink,
  SectionTitle,
} from "../guides/guide-parts.js";
import { useMoveRoute } from "../guides/move-route.js";

/** The day the rule list was last read against its sources (rule-changes.ts). */
export const RULES_REVIEWED = "2026-12-09";

const AUDIENCES = ["ALL", "STUDY", "WORK", "FAMILY"] as const;
type AudienceFilter = (typeof AUDIENCES)[number];

const AUDIENCE_PHOTO: Record<RuleAudience, PhotoId> = {
  STUDY: "study",
  WORK: "work",
  FAMILY: "family",
  EVERYONE: "travel",
};
const audiencePhoto = (rule: RuleChange): PhotoId => AUDIENCE_PHOTO[rule.audience[0] ?? "EVERYONE"];

const STATUS_ICON = { UPCOMING: CalendarClock, IN_EFFECT: ShieldCheck, BLOCKED: Gavel } as const;

/** Rule changes tab: dated changes for one country, each with its official source. */
export function RulesScreen(): JSX.Element {
  const route = useMoveRoute();
  if (route === null) return <Skeleton lines={6} className="p-6" />;
  return <RulesGuide initialCountry={route.country ?? "US"} purpose={route.purpose} />;
}

function RulesGuide({
  initialCountry,
  purpose,
}: {
  initialCountry: GuideCountry;
  purpose: string | null;
}): JSX.Element {
  const { t, i18n } = useTranslation("guides");
  const [code, setCode] = useState<GuideCountry>(initialCountry);
  const start: AudienceFilter =
    purpose === "STUDY" || purpose === "WORK" || purpose === "FAMILY" ? purpose : "ALL";
  const [audience, setAudience] = useState<AudienceFilter>(start);
  const name = countryName(code);
  const all = ruleChangesFor(code);
  const shown = all.filter(
    (r) => audience === "ALL" || r.audience.includes(audience) || r.audience.includes("EVERYONE"),
  );
  const news = visaGuideFor(code)?.news ?? null;

  return (
    <div className="flex flex-col gap-8 p-4 text-ink sm:p-6">
      <GuideHero
        photo="rules"
        country={code}
        eyebrow={t("rules.eyebrow")}
        title={t("rules.title", { country: name })}
      >
        {t("rules.body", { date: formatDate(RULES_REVIEWED, i18n.language) })}
      </GuideHero>
      <CountryPicker value={code} onChange={setCode} label={t("pickCountry")} />
      <ChipGroup label={t("rules.audienceLabel")} role="radiogroup">
        {AUDIENCES.map((a) => (
          <Chip
            key={a}
            mode="radio"
            selected={audience === a}
            onToggle={() => {
              setAudience(a);
            }}
          >
            {t(`purpose.${a}`)}
            {a === "ALL" ? null : (
              <span className="ms-1 text-ink-tertiary">
                {all.filter((r) => r.audience.includes(a as RuleAudience)).length}
              </span>
            )}
          </Chip>
        ))}
      </ChipGroup>

      <section aria-labelledby="rules-list" className="flex flex-col gap-4">
        <SectionTitle id="rules-list">
          {t("rules.listTitle", { count: shown.length, country: name })}
        </SectionTitle>
        {shown.length === 0 ? (
          <p className="max-w-2xl text-body text-ink-secondary">
            {t("rules.none", { country: name })}
          </p>
        ) : (
          <ol className="relative flex flex-col gap-5 border-s-2 border-rule ps-6">
            {shown.map((rule, i) => (
              <li key={rule.id} className="rise-in relative" style={stagger(i)}>
                <RuleCard rule={rule} />
              </li>
            ))}
          </ol>
        )}
        <PhotoCredits ids={shown.map(audiencePhoto)} />
      </section>

      {news === null ? null : (
        <section aria-labelledby="rules-news" className="flex flex-col gap-3">
          <SectionTitle id="rules-news">{t("rules.newsTitle", { country: name })}</SectionTitle>
          <p className="max-w-2xl text-small text-ink-secondary">{t("rules.newsBody")}</p>
          <OfficialLink link={news} />
        </section>
      )}
      <NotAdvice />
    </div>
  );
}

function RuleCard({ rule }: { rule: RuleChange }): JSX.Element {
  const { t, i18n } = useTranslation("guides");
  const Icon = STATUS_ICON[rule.status];
  return (
    <article className="flex flex-col gap-2 rounded-lg border border-rule bg-surface p-4">
      <span
        aria-hidden="true"
        className={cn(
          "absolute -start-[2.05rem] top-4 inline-flex size-6 items-center justify-center rounded-full ring-4 ring-ground",
          rule.status === "BLOCKED"
            ? "bg-ink-tertiary text-ground"
            : rule.status === "UPCOMING"
              ? "bg-urgent text-ink"
              : "bg-accent text-on-accent",
        )}
      >
        <Icon size={14} />
      </span>
      <p className="flex flex-wrap items-center gap-2 text-meta">
        <span
          className={cn(
            "rounded-sm px-2 py-0.5 font-bold",
            rule.status === "BLOCKED"
              ? "bg-surface text-ink-secondary ring-1 ring-rule"
              : rule.status === "UPCOMING"
                ? "bg-urgent-tint text-on-urgent"
                : "bg-selected text-on-selected",
          )}
        >
          {t(`rules.status.${rule.status}`)}
        </span>
        <span className="text-ink-secondary">
          {t(rule.status === "UPCOMING" ? "rules.from" : "rules.since", {
            date: formatDate(rule.effective, i18n.language),
          })}
        </span>
        <span className="text-ink-secondary">
          · {rule.audience.map((a) => t(`purpose.${a}`)).join(", ")}
        </span>
      </p>
      <div className="flex items-start gap-4">
        <h3 className="min-w-0 flex-1 text-title font-extrabold">{rule.title}</h3>
        <Photo id={audiencePhoto(rule)} sizes="96px" className="h-14 w-24 shrink-0 rounded-md" />
      </div>
      <p className="max-w-2xl text-body text-ink-secondary">{rule.summary}</p>
      <div className="flex flex-wrap gap-x-6 gap-y-3 pt-1">
        <OfficialLink link={rule.source} />
        {rule.alsoSee === undefined ? null : <OfficialLink link={rule.alsoSee} kind="explainer" />}
      </div>
    </article>
  );
}
