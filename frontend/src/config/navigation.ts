import { Role } from "@/store/types/auth.types";

export interface NavItem {
  href: string;
  label: string;
  guestOnly?: boolean;
  allowedRoles?: Role[];
  requireAuth?: boolean;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    href: "/events",
    label: "Events",
  },
  {
    href: "/my-registrations",
    label: "My Registrations",
    requireAuth: true,
    allowedRoles: ["ATTENDEE", "ORGANIZER"],
  },
  {
    href: "/my-payments",
    label: "My Payments",
    requireAuth: true,
    allowedRoles: ["ATTENDEE", "ORGANIZER"],
  },
  {
    href: "/organizer/events",
    label: "My Events",
    requireAuth: true,
    allowedRoles: ["ORGANIZER", "ADMIN"],
  },
  {
    href: "/organizer/events/new",
    label: "Create Event",
    requireAuth: true,
    allowedRoles: ["ORGANIZER"],
  },
  {
    href: "/admin/organizer-applications",
    label: "Applications",
    requireAuth: true,
    allowedRoles: ["ADMIN"],
  },
];

export const PROFILE_MENU_ITEMS: NavItem[] = [
  {
    href: "/become-organizer",
    label: "Become an Organizer",
    requireAuth: true,
    allowedRoles: ["ATTENDEE"],
  },
  {
    href: "/settings",
    label: "Account Settings",
    requireAuth: true,
  },
];

export function filterNavItems(
  items: NavItem[],
  isAuthenticated: boolean,
  role?: Role,
): NavItem[] {
  return items.filter((item) => {
    if (item.guestOnly && isAuthenticated) return false;
    if (item.requireAuth && !isAuthenticated) return false;
    if (item.allowedRoles && (!role || !item.allowedRoles.includes(role))) {
      return false;
    }
    return true;
  });
}
