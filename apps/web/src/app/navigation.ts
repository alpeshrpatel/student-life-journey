import {
  Building2,
  CalendarRange,
  House,
  ListChecks,
  type LucideIcon,
  Map,
  MessageCircleHeart,
} from "lucide-react";
import type { FlagKey } from "../lib/queries/use-config.js";

export interface NavItem {
  id: string;
  path: string;
  labelKey: string;
  mobileLabelKey?: string;
  icon: LucideIcon;
  mobile: boolean;
  desktop: boolean;
  /** Shown only while this feature flag is on (GET /config). */
  flag?: FlagKey;
}

/** Single source of truth for the app's navigation (07_UX_DESIGN_SYSTEM.md §1). */
export const NAV_ITEMS: readonly NavItem[] = [
  {
    id: "home",
    path: "/dashboard",
    labelKey: "nav.home",
    icon: House,
    mobile: true,
    desktop: true,
  },
  {
    id: "plan",
    path: "/plan",
    labelKey: "nav.plan",
    icon: CalendarRange,
    mobile: true,
    desktop: true,
  },
  {
    id: "tasks",
    path: "/tasks",
    labelKey: "nav.tasks",
    icon: ListChecks,
    mobile: true,
    desktop: true,
  },
  {
    id: "housing",
    path: "/housing",
    labelKey: "nav.housing",
    icon: Building2,
    mobile: true,
    desktop: true,
  },
  { id: "places", path: "/places", labelKey: "nav.places", icon: Map, mobile: true, desktop: true },
  {
    id: "concierge",
    path: "/concierge",
    labelKey: "nav.concierge",
    mobileLabelKey: "nav.chat",
    icon: MessageCircleHeart,
    mobile: true,
    desktop: true,
    flag: "conciergeEnabled",
  },
];
