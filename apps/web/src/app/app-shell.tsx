import { Ellipsis, MapPin, Settings } from "lucide-react";
import { type JSX, type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { cn } from "../lib/cn.js";
import { stagger } from "../lib/stagger.js";
import { formatDate } from "../lib/format.js";
import { useConfig } from "../lib/queries/use-config.js";
import { useDashboard } from "../lib/queries/use-dashboard.js";
import { Dialog } from "../ui/dialog.js";
import { Photo } from "../ui/photo.js";
import { Tag } from "../ui/tag.js";
import { InstallBar } from "../ui/install-bar.js";
import { OfflineBar } from "../ui/offline-bar.js";
import { ToastViewport } from "../ui/toast.js";
import { UpdateBar } from "../ui/update-bar.js";
import { NotificationBell } from "./notification-bell.js";
import { NAV_ITEMS, type NavItem } from "./navigation.js";
import { useSession } from "./session.js";

export interface AppShellProps {
  /** Right end of the mobile top bar ("N DAYS" tag, S-R0-030). */
  topBarEnd?: ReactNode;
  /** Above the sidebar user block (arrival block, S-R0-030). */
  sidebarFooter?: ReactNode;
}

function BrandTile(): JSX.Element {
  return (
    <span
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-on-accent"
      aria-hidden="true"
    >
      <MapPin size={18} strokeWidth={2} />
    </span>
  );
}

/** "N days" in the mobile top bar; nothing until loaded, or once the arrival day has passed. */
function DaysTag(): JSX.Element | null {
  const { t } = useTranslation();
  const { data } = useDashboard();
  if (data === undefined || data.daysUntilArrival < 0) return null;
  return <Tag tone="accent">{t("shell.daysTag", { count: data.daysUntilArrival })}</Tag>;
}

/** Sidebar summary of the arrival: day count, date and route. */
function ArrivalBlock(): JSX.Element | null {
  const { t, i18n } = useTranslation();
  const { data } = useDashboard();
  if (data === undefined) return null;
  const date = formatDate(data.arrivalDate, i18n.language);
  return (
    <div className="flex flex-col gap-1 border-t border-rule px-5 py-4 text-small">
      <span className="text-eyebrow font-semibold uppercase text-ink-secondary">
        {t("shell.arrival")}
      </span>
      {data.daysUntilArrival >= 0 && (
        <span className="text-screen font-extrabold text-accent">
          {t("shell.daysTag", { count: data.daysUntilArrival })}
        </span>
      )}
      <span className="text-ink-secondary">
        {data.arrivalTime === null ? date : `${date} · ${data.arrivalTime}`}
      </span>
      <span className="break-words text-ink-secondary">
        {t("hero.route", {
          ns: "dashboard",
          origin: data.origin,
          destination: data.destination,
        })}
      </span>
    </div>
  );
}

/** Chrome around every signed-in, onboarded screen: skip link, top bar + bottom tabs, sidebar. */
export function AppShell({
  topBarEnd = <DaysTag />,
  sidebarFooter = <ArrivalBlock />,
}: AppShellProps): JSX.Element {
  const { t } = useTranslation();
  const session = useSession();
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const lastPathname = useRef(pathname);

  // Move focus to the content on every route change (not on the first paint; safe under StrictMode).
  useEffect(() => {
    if (lastPathname.current !== pathname) {
      lastPathname.current = pathname;
      mainRef.current?.focus();
    }
  }, [pathname]);

  // The tab title says where you are, so a browser history list and a screen reader both know.
  const here = NAV_ITEMS.find((item) => pathname.startsWith(item.path));
  const screenName = pathname.startsWith("/settings")
    ? t("shell.settings")
    : here === undefined
      ? null
      : t(here.labelKey);
  useEffect(() => {
    document.title = screenName === null ? t("app.name") : `${screenName} · ${t("app.name")}`;
  }, [screenName, t]);

  const user = session.status === "signedIn" ? session.user : null;
  const { flags } = useConfig();
  // A tab for a feature that is switched off would open an empty screen.
  const available = NAV_ITEMS.filter((item) => item.flag === undefined || flags[item.flag]);
  const mobileItems = available.filter((item) => item.mobile);
  const desktopItems = available.filter((item) => item.desktop);

  return (
    <div className="min-h-screen bg-ground text-ink lg:flex">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-on-accent"
        onClick={(event) => {
          event.preventDefault();
          mainRef.current?.focus();
        }}
      >
        {t("shell.skip")}
      </a>

      {/* Mobile top bar (< 1024 px) */}
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-rule bg-ground px-4 py-3 lg:hidden">
        <Link to="/dashboard" className="flex min-w-0 items-center gap-2 font-extrabold">
          <BrandTile />
          <span className="truncate">{t("app.name")}</span>
        </Link>
        <div className="ms-auto flex items-center gap-2">
          {topBarEnd}
          <NotificationBell />
          <Link
            to="/settings"
            aria-label={t("shell.settings")}
            className="inline-flex size-11 items-center justify-center rounded-md text-ink"
          >
            <Settings size={20} strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Desktop sidebar (≥ 1024 px) */}
      <aside className="hidden w-61 shrink-0 flex-col border-e border-rule bg-ground lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link to="/dashboard" className="flex items-center gap-2 px-5 py-5 font-extrabold">
          <BrandTile />
          <span>{t("app.name")}</span>
        </Link>
        <nav aria-label={t("shell.primaryNav")} data-nav="sidebar">
          <ul className="flex flex-col">
            {desktopItems.map((item) => (
              <li key={item.id}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    cn(
                      "flex min-h-11 items-center gap-3 border-s-3 px-5 py-2 text-ctl font-semibold",
                      isActive
                        ? "border-accent bg-surface text-ink"
                        : "border-transparent text-ink-secondary hover:text-ink",
                    )
                  }
                >
                  <item.icon size={18} strokeWidth={2} aria-hidden="true" />
                  <span className="min-w-0 break-words">{t(item.labelKey)}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto">
          {sidebarFooter}
          <div className="border-t border-rule px-5 py-2">
            <NotificationBell />
          </div>
          {user !== null && (
            <Link
              to="/settings"

              className="block border-t border-rule px-5 py-4 text-small hover:bg-surface"
            >
              <span className="sr-only">{t("shell.settings")}: </span>
              {user.isGuest === true ? (
                <>
                  <span className="block font-semibold text-ink">{t("shell.guest")}</span>
                  <span className="block text-ink-secondary">{t("shell.guestNote")}</span>
                </>
              ) : (
                <>
                  <span className="block font-semibold text-ink">{user.name ?? user.email}</span>
                  <span className="block break-all text-ink-secondary">{user.email}</span>
                </>
              )}
            </Link>
          )}
        </div>
      </aside>

      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        className="min-w-0 flex-1 pb-[calc(56px+env(safe-area-inset-bottom))] lg:pb-0"
      >
        <OfflineBar />
        <div key={pathname} className="page-in mx-auto max-w-280">
          <Outlet />
        </div>
      </main>

      <ToastViewport />

      {/* Update and install notices float above the mobile tabs, or sit bottom-left on desktop. */}
      <div className="fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom))] z-10 flex flex-col lg:bottom-0 lg:start-61 lg:end-auto lg:max-w-md">
        <UpdateBar />
        <InstallBar />
      </div>

      {/* Mobile bottom tabs (< 1024 px) */}
      <nav
        aria-label={t("shell.primaryNav")}
        data-nav="tabs"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-rule bg-ground pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid grid-flow-col auto-cols-fr">
          {mobileItems.map((item) => (
            <li key={item.id}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    "group relative flex min-h-14 flex-col items-center justify-center gap-1 whitespace-nowrap px-0.5 text-meta font-semibold transition-colors duration-(--duration-base)",
                    "before:absolute before:inset-x-2 before:top-0 before:h-0.75 before:origin-center before:bg-accent before:transition-transform before:duration-(--duration-base) before:ease-out",
                    isActive
                      ? "text-accent before:scale-x-100"
                      : "text-ink-secondary before:scale-x-0",
                  )
                }
              >
                <item.icon
                  size={20}
                  strokeWidth={2}
                  aria-hidden="true"
                  className="transition-transform duration-(--duration-base) group-aria-[current=page]:-translate-y-px group-aria-[current=page]:scale-110"
                />
                <span>{t(item.mobileLabelKey ?? item.labelKey)}</span>
              </NavLink>
            </li>
          ))}
          <li>
            <MoreTab items={available.filter((item) => !item.mobile)} />
          </li>
        </ul>
      </nav>
    </div>
  );
}

const TAB_CLASS =
  "group relative flex min-h-14 w-full flex-col items-center justify-center gap-1 whitespace-nowrap px-0.5 text-meta font-semibold transition-colors duration-(--duration-base)";

/** The fifth phone tab: a sheet with every screen that has no tab of its own, with its photo. */
function MoreTab({ items }: { items: NavItem[] }): JSX.Element {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const here = items.some((item) => pathname.startsWith(item.path)) || pathname === "/settings";
  // Close the sheet whenever the route changes (a link inside it was followed).
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setOpen(true);
        }}
        className={cn(TAB_CLASS, here ? "text-accent" : "text-ink-secondary")}
      >
        <Ellipsis size={20} strokeWidth={2} aria-hidden="true" />
        <span>{t("nav.more")}</span>
      </button>
      <Dialog open={open} onOpenChange={setOpen} title={t("nav.moreTitle")}>
        <ul className="grid grid-cols-2 gap-3">
          {items.map((item, index) => (
            <li key={item.id}>
              <Link
                to={item.path}
                aria-current={pathname.startsWith(item.path) ? "page" : undefined}
                style={stagger(index)}
                className="rise-in group relative flex h-28 overflow-hidden rounded-md bg-ink text-ground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-[current=page]:ring-2 aria-[current=page]:ring-accent"
              >
                {item.photo === undefined ? null : (
                  <Photo
                    id={item.photo}
                    className="absolute inset-0 size-full opacity-70 transition-transform duration-(--duration-base) group-hover:scale-105"
                  />
                )}
                <span className="absolute inset-0 bg-linear-to-t from-ink/90 via-ink/40 to-transparent" />
                <span className="relative mt-auto flex items-center gap-2 p-3 font-bold">
                  <item.icon size={18} strokeWidth={2} aria-hidden="true" />
                  {t(item.labelKey)}
                </span>
              </Link>
            </li>
          ))}
          <li>
            <Link
              to="/settings"
              className="flex h-28 items-end gap-2 rounded-md border border-rule p-3 font-bold text-ink focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Settings size={18} strokeWidth={2} aria-hidden="true" />
              {t("shell.settings")}
            </Link>
          </li>
        </ul>
      </Dialog>
    </>
  );
}
