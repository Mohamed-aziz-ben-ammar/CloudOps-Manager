"use client";
import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Layers } from "lucide-react";
import { dashboardApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, PageHeader } from "@/components/ui/feedback";
import { Select } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { AlertsPanel } from "./alerts-panel";

/** Alerts are listed per environment by the API, so the page works inside one selected environment. */
export function AlertsView() {
  const params = useSearchParams();
  const filters = useQuery({ queryKey: qk.dashboard.filters, queryFn: dashboardApi.filters });
  const [sel, setSel] = React.useState<{ projectId?: string; envId?: string }>({});

  const projects = filters.data?.projects ?? [];
  const projectId = sel.projectId ?? params.get("project") ?? projects.find((p) => p.environments.length > 0)?.idProject;
  const project = projects.find((p) => p.idProject === projectId);
  const envId = sel.envId ?? (sel.projectId ? undefined : params.get("env") ?? undefined) ?? project?.environments[0]?.idEnv;
  const env = project?.environments.find((e) => e.idEnv === envId);

  const summary = useQuery({
    queryKey: qk.dashboard.summary({ projectId, environmentId: envId }),
    queryFn: () => dashboardApi.summary({ projectId, environmentId: envId }),
    enabled: !!env, refetchInterval: 60_000,
  });
  const a = summary.data?.counters.alerts;

  return (
    <>
      <PageHeader title="Alerts" description="Active alerts and full history for an environment. Resolved alerts are never removed."
        actions={projects.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <div className="w-44"><label htmlFor="alerts-project" className="sr-only">Project</label>
              <Select id="alerts-project" value={projectId ?? ""} onChange={(e) => setSel({ projectId: e.target.value })}>
                {projects.map((p) => <option key={p.idProject} value={p.idProject}>{p.name}</option>)}
              </Select></div>
            <div className="w-44"><label htmlFor="alerts-env" className="sr-only">Environment</label>
              <Select id="alerts-env" value={envId ?? ""} onChange={(e) => setSel({ projectId, envId: e.target.value })} disabled={!project?.environments.length}>
                {project?.environments.map((e) => <option key={e.idEnv} value={e.idEnv}>{e.name}</option>)}
              </Select></div>
          </div>
        )} />

      {filters.isError ? <ErrorState error={filters.error} onRetry={() => void filters.refetch()} /> : !filters.data ? <Skeleton className="h-96" /> : !env || !projectId || !envId ? (
        <EmptyState icon={Layers} title="No environments to show" description="Create a project with at least one environment to start receiving alerts." />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[{ label: "Active", v: a?.active, c: "text-foreground" }, { label: "Critical", v: a?.critical, c: "text-danger" }, { label: "Warning", v: a?.warning, c: "text-warning" }, { label: "Info", v: a?.info, c: "text-info" }].map((k) => (
              <Card key={k.label} className="px-4 py-3">
                <p className="text-xs text-muted-foreground">{k.label}</p>
                <p className={`text-2xl font-semibold tabular-nums ${k.c}`}>{k.v === undefined ? "–" : <AnimatedNumber value={k.v} />}</p>
              </Card>
            ))}
          </div>
          <AlertsPanel key={envId} envId={envId} projectId={projectId} initialAlertId={params.get("env") === envId ? params.get("alert") : null} />
        </>
      )}
    </>
  );
}
