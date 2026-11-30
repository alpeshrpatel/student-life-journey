import { useTranslation } from "react-i18next";

export type PlaceholderTitleKey =
  | "home"
  | "notFound"
  | "signin"
  | "onboarding"
  | "dashboard"
  | "plan"
  | "tasks"
  | "housing"
  | "places"
  | "concierge"
  | "settings";

export function PlaceholderScreen({
  titleKey,
  inShell = false,
}: {
  titleKey: PlaceholderTitleKey;
  /** Inside the app shell, which already provides `<main>`. */
  inShell?: boolean;
}) {
  const { t } = useTranslation();
  const Root = inShell ? "div" : "main";
  return (
    <Root className={inShell ? "p-6 text-ink" : "min-h-screen bg-ground p-6 text-ink"}>
      <h1 className="border-b-2 border-rule pb-3 text-screen font-extrabold">
        {t(`placeholder.${titleKey}`)}
      </h1>
    </Root>
  );
}
