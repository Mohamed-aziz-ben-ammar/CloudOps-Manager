import type { DashboardFilterValue, DashboardRange } from "./api/types";

export const qk = {
  session: ["session"] as const,
  dashboard: {
    filters: ["dashboard", "filters"] as const,
    summary: (f: DashboardFilterValue) => ["dashboard", "summary", f.projectId ?? null, f.environmentId ?? null] as const,
    metrics: (f: DashboardFilterValue, r: DashboardRange) => ["dashboard", "metrics", f.projectId ?? null, f.environmentId ?? null, r] as const,
    alerts: (envIds: string[]) => ["dashboard", "alerts", ...envIds] as const,
  },
  projects: {
    all: ["projects"] as const,
    list: (p: object) => ["projects", "list", p] as const,
    detail: (id: string) => ["projects", "detail", id] as const,
    members: (id: string) => ["projects", id, "members"] as const,
  },
  environments: {
    list: (projectId: string) => ["environments", projectId] as const,
    detail: (projectId: string, envId: string) => ["environments", projectId, envId] as const,
  },
  servers: {
    list: (envId: string) => ["servers", envId] as const,
    detail: (envId: string, id: string) => ["servers", envId, id] as const,
  },
  applications: {
    list: (serverId: string, p: object) => ["applications", serverId, p] as const,
    server: (serverId: string) => ["applications", serverId] as const,
  },
  alerts: {
    env: (envId: string) => ["alerts", envId] as const,
    list: (envId: string, p: object) => ["alerts", envId, "list", p] as const,
  },
  thresholds: (envId: string, serverId: string) => ["thresholds", envId, serverId] as const,
  metrics: {
    server: (envId: string, serverId: string) => ["metrics", envId, serverId] as const,
    latest: (envId: string, serverId: string) => ["metrics", envId, serverId, "latest"] as const,
    list: (envId: string, serverId: string, p: object) => ["metrics", envId, serverId, "list", p] as const,
  },
  users: (p: object) => ["users", p] as const,
};
