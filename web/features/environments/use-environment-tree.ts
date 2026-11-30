"use client";
import { useQueries, useQuery } from "@tanstack/react-query";
import { dashboardApi, environmentsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import type { Environment } from "@/lib/api/types";

export interface ProjectNode { idProject: string; name: string; environments: Environment[] }

/**
 * Every project with its environments (including server counts). Project names come from
 * GET /dashboard/filters, which every role can read; counts come from one environments call per project.
 */
export function useEnvironmentTree() {
  const filters = useQuery({ queryKey: qk.dashboard.filters, queryFn: dashboardApi.filters });
  const projects = filters.data?.projects ?? [];
  const envs = useQueries({ queries: projects.map((p) => ({ queryKey: qk.environments.list(p.idProject), queryFn: () => environmentsApi.list(p.idProject) })) });
  const tree: ProjectNode[] = projects.map((p, i) => ({ idProject: p.idProject, name: p.name, environments: envs[i]?.data ?? [] }));
  return { tree, isLoading: filters.isLoading || envs.some((q) => q.isLoading), error: filters.error ?? envs.find((q) => q.error)?.error ?? null, refetch: () => { void filters.refetch(); envs.forEach((q) => void q.refetch()); } };
}
