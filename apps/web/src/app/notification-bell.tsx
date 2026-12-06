import { Bell } from "lucide-react";
import { type JSX, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { formatAgo } from "../lib/format.js";
import { useMarkNotificationsRead } from "../lib/mutations/use-mark-notifications-read.js";
import { useOnline } from "../lib/offline/use-online.js";
import { useNotifications } from "../lib/queries/use-notifications.js";
import { Button } from "../ui/button.js";
import { Dialog } from "../ui/dialog.js";
import { Tag } from "../ui/tag.js";

/** Only a path inside this app may be opened from a reminder; `//host` would leave the app. */
export function isAppPath(url: string): boolean {
  return url.startsWith("/") && !url.startsWith("//");
}

/** The bell in the top bar and sidebar: unread count in its name, reminders in a panel. */
export function NotificationBell({ className }: { className?: string }): JSX.Element {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const online = useOnline();
  const query = useNotifications();
  const markRead = useMarkNotificationsRead();
  const [open, setOpen] = useState(false);
  const unread = query.data?.unreadCount ?? 0;
  const items = query.data?.notifications ?? [];

  return (
    <>
      <Button
        variant="icon"
        className={className}
        aria-label={
          unread > 0 ? t("notifications.labelUnread", { count: unread }) : t("notifications.label")
        }
        onClick={() => setOpen(true)}
      >
        <span className="relative inline-flex">
          <Bell size={20} strokeWidth={2} aria-hidden="true" />
          {unread > 0 ? (
            <span
              aria-hidden="true"
              data-testid="unread-marker"
              className="absolute -end-1 -top-1 size-2 bg-urgent"
            />
          ) : null}
        </span>
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={t("notifications.title")}
        actions={
          unread > 0 ? (
            <Button variant="ghost" disabled={!online} onClick={() => markRead.mutate("all")}>
              {t("notifications.markAll")}
            </Button>
          ) : undefined
        }
      >
        {query.isError && items.length === 0 ? (
          <p className="text-small text-ink-secondary">{t("notifications.loadFailed")}</p>
        ) : items.length === 0 ? (
          <div className="flex flex-col gap-1">
            <p className="text-body font-bold">{t("notifications.emptyTitle")}</p>
            <p className="text-small text-ink-secondary">{t("notifications.emptyBody")}</p>
          </div>
        ) : (
          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.id} className="border-b border-rule last:border-b-0">
                <button
                  type="button"
                  className="flex min-h-11 w-full flex-col items-start gap-1 py-3 text-start"
                  onClick={() => {
                    if (!item.read) markRead.mutate({ id: item.id });
                    setOpen(false);
                    if (isAppPath(item.actionUrl)) void navigate(item.actionUrl);
                  }}
                >
                  <span className="flex items-center gap-2">
                    <strong className="text-body">{item.title}</strong>
                    {item.read ? null : <Tag tone="accent">{t("notifications.new")}</Tag>}
                  </span>
                  <span className="text-small">{item.body}</span>
                  <span className="text-meta text-ink-secondary">
                    {formatAgo(Date.parse(item.createdAt), i18n.language)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Dialog>
    </>
  );
}
