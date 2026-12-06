import { WifiOff } from "lucide-react";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";
import { formatAgo } from "../lib/format.js";
import { useLastSyncedAt, useSettledOffline } from "../lib/offline/use-online.js";

/**
 * Shown under the top bar while the connection is down (S-R2-005). It reports; it never blocks
 * anything. The one-second settle in `useSettledOffline` keeps a flicker from announcing itself.
 */
export function OfflineBar(): JSX.Element {
  const { t, i18n } = useTranslation();
  const offline = useSettledOffline();
  const lastSyncedAt = useLastSyncedAt();
  // The live region is always in the page, so a screen reader announces the text when it appears.
  return (
    <div role="status" data-testid="offline-bar">
      {offline && (
        <div className="flex items-center gap-2 border-b border-rule bg-surface px-4 py-2 text-small font-semibold text-ink">
          <WifiOff size={16} strokeWidth={2} aria-hidden="true" className="shrink-0" />
          <span className="min-w-0 break-words">
            {lastSyncedAt === null
              ? t("offline.bar")
              : t("offline.barSince", { when: formatAgo(lastSyncedAt, i18n.language) })}
          </span>
        </div>
      )}
    </div>
  );
}
