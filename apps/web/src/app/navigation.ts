import {
  Building2,
  CalendarRange,
  FileText,
  House,
  ListChecks,
  type LucideIcon,
  Map,
  MessageCircleHeart,
  Newspaper,
  Stamp,
} from "lucide-react";
import type { PhotoId } from "../content/photos.js";
import type { FlagKey } from "../lib/queries/use-config.js";

export interface NavItem {
  id: string;
  path: string;
  labelKey: string;
  mobileLabelKey?: string;
  icon: LucideIcon;
  /** In the bottom tab bar; the rest sit behind "More" on phones. */
  mobile: boolean;
  desktop: boolean;
  /** Photo on the phone "More" sheet. */
  photo?: PhotoId;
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
    photo: "travel",
    path: "/plan",
    labelKey: "nav.plan",
    icon: CalendarRange,
    mobile: false,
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
  {
    id: "places",
    photo: "food",
    path: "/places",
    labelKey: "nav.places",
    icon: Map,
    mobile: false,
    desktop: true,
  },
  { id: "visa", path: "/visa", labelKey: "nav.visa", icon: Stamp, mobile: true, desktop: true },
  {
    id: "documents",
    photo: "documents",
    path: "/documents",
    labelKey: "nav.documents",
    mobileLabelKey: "nav.docs",
    icon: FileText,
    mobile: false,
    desktop: true,
  },
  {
    id: "rules",
    photo: "rules",
    path: "/rules",
    labelKey: "nav.rules",
    icon: Newspaper,
    mobile: false,
    desktop: true,
  },
  {
    id: "concierge",
    photo: "daily",
    path: "/concierge",
    labelKey: "nav.concierge",
    mobileLabelKey: "nav.chat",
    icon: MessageCircleHeart,
    mobile: false,
    desktop: true,
    flag: "conciergeEnabled",
  },
];
