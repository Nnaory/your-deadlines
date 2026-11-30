import {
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
  label: string;
  icon: LucideIcon;
};

/** Desktop sidebar order. docs/DESIGN.md §6.1 */
export const MAIN_NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/schedule", label: "Schedule", icon: CalendarDays },
  { href: "/deadlines", label: "Deadlines", icon: ListChecks },
  { href: "/courses", label: "Courses", icon: BookOpen },
  { href: "/files", label: "File Manager", icon: FolderOpen },
  { href: "/attendance", label: "Attendance", icon: ClipboardCheck },
];

export const SEMESTERS_NAV: NavItem = {
  href: "/semesters",
  label: "Semesters",
  icon: Layers,
};

export const PROFILE_NAV: NavItem = {
  href: "/profile",
  label: "Profile",
  icon: UserRound,
};

export const SETTINGS_NAV: NavItem = {
  href: "/settings",
  label: "Settings",
  icon: Settings,
};

/** Items reachable through "More" on mobile. docs/DESIGN.md §5.3 */
export const MORE_NAV: NavItem[] = [
  MAIN_NAV[3],
  MAIN_NAV[4],
  MAIN_NAV[5],
  PROFILE_NAV,
  SEMESTERS_NAV,
  SETTINGS_NAV,
];

export const MORE_ITEM: NavItem = { href: "/more", label: "More", icon: Ellipsis };

/** Mobile bottom navigation: Home, Schedule, Deadlines, More. */
export const BOTTOM_NAV: NavItem[] = [
  { ...MAIN_NAV[0], label: "Home" },
  MAIN_NAV[1],
  MAIN_NAV[2],
  MORE_ITEM,
];

export function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function titleFor(pathname: string) {
  if (pathname === "/") return "Dashboard";
  const all = [...MAIN_NAV, PROFILE_NAV, SEMESTERS_NAV, SETTINGS_NAV, MORE_ITEM];
  return all.find((item) => item.href !== "/" && isActive(pathname, item.href))?.label ?? "";
}
