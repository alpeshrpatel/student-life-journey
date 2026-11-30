import { MapPin, Settings } from "lucide-react";
import { type JSX, type ReactNode, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { cn } from "../lib/cn.js";
import { NAV_ITEMS } from "./navigation.js";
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

/** Chrome around every signed-in, onboarded screen: skip link, top bar + bottom tabs, sidebar. */
export function AppShell({ topBarEnd, sidebarFooter }: AppShellProps): JSX.Element {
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

  const user = session.status === "signedIn" ? session.user : null;
  const mobileItems = NAV_ITEMS.filter((item) => item.mobile);
  const desktopItems = NAV_ITEMS.filter((item) => item.desktop);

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
                      "flex min-h-11 items-center gap-3 border-s-3 px-5 py-2 text-control font-semibold",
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
          {user !== null && (
            <Link
              to="/settings"
              className="block border-t border-rule px-5 py-4 text-small hover:bg-surface"
            >
              <span className="block font-semibold text-ink">{user.name ?? user.email}</span>
              <span className="block break-all text-ink-tertiary">{user.email}</span>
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
        <div className="mx-auto max-w-280">
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom tabs (< 1024 px) */}
      <nav
        aria-label={t("shell.primaryNav")}
        data-nav="tabs"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-rule bg-ground pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {mobileItems.map((item) => (
            <li key={item.id}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    "relative flex min-h-14 flex-col items-center justify-center gap-1 whitespace-nowrap px-1 text-meta font-semibold",
                    isActive
                      ? "text-accent before:absolute before:inset-x-3 before:top-0 before:h-0.75 before:bg-accent"
                      : "text-ink-secondary",
                  )
                }
              >
                <item.icon size={20} strokeWidth={2} aria-hidden="true" />
                <span>{t(item.mobileLabelKey ?? item.labelKey)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
