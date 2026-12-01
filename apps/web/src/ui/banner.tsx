import type { JSX, ReactNode } from "react";
import { cn } from "../lib/cn.js";

export interface BannerProps {
  tone: "info" | "urgent";
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  role?: "status" | "alert" | "note";
}

/** A standing notice. The title carries the message; an icon is only decoration. */
export function Banner({ tone, icon, title, children, action, role }: BannerProps): JSX.Element {
  return (
    <div
      role={role ?? (tone === "info" ? "note" : "status")}
      className={cn(
        "flex gap-3 px-4 py-3",
        tone === "info"
          ? "border-t-2 border-ink bg-surface text-ink"
          : "border-s-4 border-urgent bg-urgent-tint text-on-urgent",
      )}
    >
      {icon === undefined ? null : (
        <span aria-hidden="true" className="mt-0.5 inline-flex shrink-0">
          {icon}
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-body font-bold break-words">{title}</p>
        {children === undefined ? null : <div className="text-small">{children}</div>}
        {action === undefined ? null : <div className="mt-1">{action}</div>}
      </div>
    </div>
  );
}
