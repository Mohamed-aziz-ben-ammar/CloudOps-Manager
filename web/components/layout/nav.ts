import { BellRing, Boxes, FolderKanban, Layers, LayoutDashboard, Server, Settings, Users } from "lucide-react";
import type { Capability } from "@/lib/permissions";

export interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Hidden from roles that do not hold this capability. */
  requires?: Capability;
  badge?: "alerts";
}
export interface NavGroup { label: string; items: NavItem[] }

export const NAV: NavGroup[] = [
  {
    label: "Monitor",
    items: [
      { href: "/", label: "Overview", icon: LayoutDashboard },
      { href: "/alerts", label: "Alerts", icon: BellRing, badge: "alerts" },
    ],
  },
  {
    label: "Infrastructure",
    items: [
      { href: "/projects", label: "Projects", icon: FolderKanban },
      { href: "/environments", label: "Environments", icon: Layers },
      { href: "/servers", label: "Servers", icon: Server, requires: "server.read" },
      { href: "/applications", label: "Applications", icon: Boxes, requires: "server.read" },
    ],
  },
  {
    label: "Organization",
    items: [
      { href: "/team", label: "Team", icon: Users, requires: "users.read" },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
