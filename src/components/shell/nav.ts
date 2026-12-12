import type { MessageKey } from "@/lib/i18n";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Ellipsis,
  FolderOpen,
  Layers,
  LayoutDashboard,
  ListChecks,
  Settings,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  labelKey: MessageKey;
  icon: LucideIcon;
};

/** Desktop sidebar order. docs/DESIGN.md §6.1 */
export const MAIN_NAV: NavItem[] = [
  { href: "/", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { href: "/schedule", labelKey: "nav.schedule", icon: CalendarDays },
  { href: "/deadlines", labelKey: "nav.deadlines", icon: ListChecks },
  { href: "/courses", labelKey: "nav.courses", icon: BookOpen },
  { href: "/files", labelKey: "nav.files", icon: FolderOpen },
  { href: "/attendance", labelKey: "nav.attendance", icon: ClipboardCheck },
  { href: "/statistics", labelKey: "nav.statistics", icon: BarChart3 },
];

export const SEMESTERS_NAV: NavItem = {
  href: "/semesters",
  labelKey: "nav.semesters",
  icon: Layers,
};

export const PROFILE_NAV: NavItem = {
  href: "/profile",
  labelKey: "nav.profile",
  icon: UserRound,
};

export const SETTINGS_NAV: NavItem = {
  href: "/settings",
  labelKey: "nav.settings",
  icon: Settings,
};

/** Items reachable through "More" on mobile. docs/DESIGN.md §5.3 */
export const MORE_NAV: NavItem[] = [
  MAIN_NAV[3],
  MAIN_NAV[4],
  MAIN_NAV[5],
  MAIN_NAV[6],
  PROFILE_NAV,
  SEMESTERS_NAV,
  SETTINGS_NAV,
];

export const MORE_ITEM: NavItem = { href: "/more", labelKey: "nav.more", icon: Ellipsis };

/** Mobile bottom navigation: Home, Schedule, Deadlines, More. */
export const BOTTOM_NAV: NavItem[] = [
  { ...MAIN_NAV[0], labelKey: "nav.home" },
  MAIN_NAV[1],
  MAIN_NAV[2],
  MORE_ITEM,
];

export function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Key of the page title for an address, or null. */
export function titleKeyFor(pathname: string): MessageKey | null {
  if (pathname === "/") return "nav.dashboard";
  const all = [...MAIN_NAV, PROFILE_NAV, SEMESTERS_NAV, SETTINGS_NAV, MORE_ITEM];
  return all.find((item) => item.href !== "/" && isActive(pathname, item.href))?.labelKey ?? null;
}
