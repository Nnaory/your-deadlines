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

const DASHBOARD: NavItem = { href: "/", labelKey: "nav.dashboard", icon: LayoutDashboard };
const SCHEDULE: NavItem = { href: "/schedule", labelKey: "nav.schedule", icon: CalendarDays };
const DEADLINES: NavItem = { href: "/deadlines", labelKey: "nav.deadlines", icon: ListChecks };
const FILES: NavItem = { href: "/files", labelKey: "nav.files", icon: FolderOpen };
const ATTENDANCE: NavItem = { href: "/attendance", labelKey: "nav.attendance", icon: ClipboardCheck };
const COURSES: NavItem = { href: "/courses", labelKey: "nav.courses", icon: BookOpen };
const STATISTICS: NavItem = { href: "/statistics", labelKey: "nav.statistics", icon: BarChart3 };

/** Sidebar and rail order. docs/DESIGN_NEW.md section 5.1 */
export const MAIN_NAV: NavItem[] = [DASHBOARD, SCHEDULE, DEADLINES, FILES, ATTENDANCE, COURSES, STATISTICS];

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

/** Items in the "More" sheet on phones. docs/DESIGN_NEW.md section 5.4 */
export const MORE_NAV: NavItem[] = [COURSES, FILES, ATTENDANCE, STATISTICS, PROFILE_NAV, SEMESTERS_NAV, SETTINGS_NAV];

/** The fourth bottom item. It opens the sheet; it is not a page, so it has no address. */
export const MORE_ITEM = { labelKey: "nav.more" as MessageKey, icon: Ellipsis };

/** Bottom navigation on phones: Home, Schedule, Deadlines, then More. */
export const BOTTOM_NAV: NavItem[] = [{ ...DASHBOARD, labelKey: "nav.home" }, SCHEDULE, DEADLINES];

export function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Key of the page title for an address, or null. */
export function titleKeyFor(pathname: string): MessageKey | null {
  if (pathname === "/") return "nav.dashboard";
  const all = [...MAIN_NAV, PROFILE_NAV, SEMESTERS_NAV, SETTINGS_NAV];
  return all.find((item) => item.href !== "/" && isActive(pathname, item.href))?.labelKey ?? null;
}