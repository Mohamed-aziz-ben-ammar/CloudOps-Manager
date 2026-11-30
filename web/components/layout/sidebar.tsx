"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { useAuth } from "./auth-context";
import { Brand } from "./brand";
import { NAV, isActive } from "./nav";

/** Navigation list, shared by the desktop sidebar and the mobile drawer. */
export function NavList({ collapsed = false, onNavigate, idPrefix }: { collapsed?: boolean; onNavigate?: () => void; idPrefix: string }) {
  const pathname = usePathname();
  const { role } = useAuth();
  // Same query (and cache entry) as the dashboard's unfiltered summary: a live active-alert count.
  const summary = useQuery({ queryKey: qk.dashboard.summary({}), queryFn: () => dashboardApi.summary({}), refetchInterval: 60_000 });
  const activeAlerts = summary.data?.counters.alerts.active ?? 0;

  return (
    <nav aria-label="Primary" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {NAV.map((group) => {
        const items = group.items.filter((item) => !item.requires || can(role, item.requires));
        if (items.length === 0) return null;
        return (
          <div key={group.label}>
            {!collapsed && <p className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">{group.label}</p>}
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                const showBadge = item.badge === "alerts" && activeAlerts > 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition-colors",
                        active ? "text-foreground" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                        collapsed && "justify-center",
                      )}
                    >
                      {active && (
                        <motion.span layoutId={`${idPrefix}-nav-active`} className="absolute inset-0 rounded-lg bg-muted" transition={{ type: "spring", stiffness: 500, damping: 40 }} />
                      )}
                      <Icon className={cn("relative size-4 shrink-0 transition-colors", active && "text-primary")} />
                      {!collapsed && <span className="relative flex-1 truncate">{item.label}</span>}
                      {showBadge && !collapsed && (
                        <span className="relative rounded-full bg-danger/15 px-1.5 text-xs font-semibold tabular-nums text-danger">{activeAlerts}</span>
                      )}
                      {showBadge && collapsed && <span className="absolute right-2 top-1.5 size-2 rounded-full bg-danger" aria-hidden />}
                      {showBadge && <span className="sr-only">{activeAlerts} active alerts</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 68 : 244 }}
      transition={{ type: "spring", stiffness: 420, damping: 40 }}
      className="hidden shrink-0 flex-col overflow-hidden border-r border-border bg-card/50 lg:flex"
    >
      <div className={cn("flex h-14 shrink-0 items-center border-b border-border", collapsed ? "justify-center" : "px-5")}>
        <Link href="/" aria-label="CloudOps Manager home"><Brand collapsed={collapsed} /></Link>
      </div>
      <NavList collapsed={collapsed} idPrefix="desktop" />
    </motion.aside>
  );
}
