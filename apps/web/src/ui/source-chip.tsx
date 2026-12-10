import type { Freshness } from "@slj/domain";
import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "../lib/cn.js";

export interface SourceChipProps {
  host: string;
  /** Formatted date the link was last opened, or null when it never was. */
  checkedOn: string | null;
  freshness: Freshness;
  /** "official" (a government page, the default) or "explainer" (a university or news page). */
  kind?: "official" | "explainer";
}

/** "Official · gov.uk · checked 5 Dec 2026": where a fact comes from and how old the check is. */
export function SourceChip({ host, checkedOn, freshness, kind = "official" }: SourceChipProps) {
  const { t } = useTranslation();
  const warn = freshness !== "fresh";
  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-center gap-x-1.5 rounded-sm px-2 py-0.5 text-meta",
        warn ? "bg-urgent-tint text-on-urgent" : "bg-surface text-ink-secondary",
      )}
    >
      <ExternalLink size={12} aria-hidden="true" />
      <span>
        {t(kind === "official" ? "source.official" : "source.explainer")} · {host} ·{" "}
        {checkedOn === null ? t("source.unchecked") : t("source.checked", { date: checkedOn })}
        {freshness === "stale" || freshness === "old" ? ` · ${t("source.maybeOld")}` : null}
      </span>
    </span>
  );
}
