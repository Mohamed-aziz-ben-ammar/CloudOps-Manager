"use client";
import * as React from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { environmentsApi, projectsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { can } from "@/lib/permissions";
import { useAuth } from "@/components/layout/auth-context";
import { ErrorState, PageHeader } from "@/components/ui/feedback";
import { Skeleton } from "@/components/ui/skeleton";
import { EnvBadge } from "@/components/ui/status";
import { TabPanel, Tabs } from "@/components/ui/tabs";
import { AlertsPanel } from "@/features/alerts/alerts-panel";
import { ServersPanel } from "@/features/servers/servers-panel";

type Tab = "servers" | "alerts";

export function EnvironmentDetailView() {
  const { projectId, envId } = useParams<{ projectId: string; envId: string }>();
  const { role } = useAuth();
  const canServers = can(role, "server.read");
  const [tab, setTab] = React.useState<Tab>(canServers ? "servers" : "alerts");

  const project = useQuery({ queryKey: qk.projects.detail(projectId), queryFn: () => projectsApi.get(projectId) });
  const env = useQuery({ queryKey: qk.environments.detail(projectId, envId), queryFn: () => environmentsApi.get(projectId, envId) });

  const crumbs = [{ label: "Projects", href: "/projects" }, { label: project.data?.name ?? "Project", href: `/projects/${projectId}` }, { label: env.data?.name ?? "Environment" }];
  if (env.isError) return <><PageHeader title="Environment" crumbs={crumbs} /><ErrorState error={env.error} onRetry={() => void env.refetch()} /></>;
  if (!env.data) return <div className="space-y-4" role="status" aria-label="Loading environment"><Skeleton className="h-4 w-48" /><Skeleton className="h-9 w-64" /><Skeleton className="h-64" /></div>;

  return (
    <>
      <PageHeader crumbs={crumbs} title={env.data.name} meta={<EnvBadge name={env.data.name} />}
        description={`${project.data?.name ?? "Project"} · ${env.data._count?.servers ?? 0} server${env.data._count?.servers === 1 ? "" : "s"}`} />
      <Tabs id="env" label="Environment sections" value={tab} onChange={setTab} tabs={[
        ...(canServers ? [{ value: "servers" as const, label: "Servers", count: env.data._count?.servers }] : []),
        { value: "alerts" as const, label: "Alerts" },
      ]} />
      {canServers && <TabPanel id="env" value="servers" active={tab === "servers"}><ServersPanel envId={envId} projectId={projectId} writable={can(role, "server.write")} /></TabPanel>}
      <TabPanel id="env" value="alerts" active={tab === "alerts"}><AlertsPanel envId={envId} projectId={projectId} /></TabPanel>
    </>
  );
}
