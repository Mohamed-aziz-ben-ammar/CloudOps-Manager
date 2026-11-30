"use client";
import * as React from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, Pencil, Trash2 } from "lucide-react";
import { projectsApi, serversApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { can } from "@/lib/permissions";
import { shortId } from "@/lib/labels";
import { notifyError, notifySuccess } from "@/lib/notify";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/components/layout/auth-context";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorState, PageHeader } from "@/components/ui/feedback";
import { Skeleton } from "@/components/ui/skeleton";
import { ServerStatusBadge } from "@/components/ui/status";
import { TabPanel, Tabs } from "@/components/ui/tabs";
import { AlertsPanel } from "@/features/alerts/alerts-panel";
import { ApplicationsPanel } from "@/features/applications/applications-panel";
import { MetricsPanel } from "@/features/metrics/metrics-panel";
import { ServerFormDialog } from "./server-form-dialog";
import { ThresholdsPanel } from "./thresholds-panel";

type Tab = "metrics" | "applications" | "thresholds" | "alerts";
const TABS: Tab[] = ["metrics", "applications", "thresholds", "alerts"];

function Spec({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className={mono ? "font-mono text-sm" : "text-sm font-medium"}>{value}</dd></div>;
}

export function ServerDetailView() {
  const { projectId, envId, serverId } = useParams<{ projectId: string; envId: string; serverId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const initial = useSearchParams().get("tab") as Tab | null;
  const [tab, setTab] = React.useState<Tab>(initial && TABS.includes(initial) ? initial : "metrics");
  const [editing, setEditing] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const project = useQuery({ queryKey: qk.projects.detail(projectId), queryFn: () => projectsApi.get(projectId) });
  // Viewers receive 403 from the servers API; the page then falls back to a read-only view built from the id.
  const server = useQuery({ queryKey: qk.servers.detail(envId, serverId), queryFn: () => serversApi.get(envId, serverId), enabled: can(role, "server.read") });

  const remove = useMutation({
    mutationFn: () => serversApi.remove(envId, serverId),
    onSuccess: async () => {
      notifySuccess("Server deleted");
      router.replace(`/projects/${projectId}/environments/${envId}`);
      await queryClient.invalidateQueries({ queryKey: qk.servers.list(envId) });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: notifyError,
  });

  const envName = project.data?.environments.find((e) => e.idEnv === envId)?.name ?? "Environment";
  const crumbs = [{ label: "Projects", href: "/projects" }, { label: project.data?.name ?? "Project", href: `/projects/${projectId}` }, { label: envName, href: `/projects/${projectId}/environments/${envId}` }, { label: shortId(serverId) }];
  const writable = can(role, "server.write");

  if (server.isError && !(server.error instanceof ApiError && server.error.status === 403)) {
    return <><PageHeader title="Server" crumbs={crumbs} /><ErrorState error={server.error} onRetry={() => void server.refetch()} /></>;
  }
  const s = server.data;
  if (can(role, "server.read") && !s) return <div className="space-y-4" role="status" aria-label="Loading server"><Skeleton className="h-4 w-48" /><Skeleton className="h-9 w-72" /><Skeleton className="h-28" /></div>;

  return (
    <>
      <PageHeader crumbs={crumbs} title={s ? `${s.provider} · ${s.region}` : `Server ${shortId(serverId)}`} meta={s && <ServerStatusBadge status={s.status} />}
        description={!s ? "Your role cannot read server inventory details, but you can view this server’s metrics, applications, thresholds and alerts." : undefined}
        actions={writable && s && (<><Button variant="secondary" onClick={() => setEditing(true)}><Pencil /> Edit</Button><Button variant="outlineDanger" onClick={() => setDeleting(true)}><Trash2 /> Delete</Button></>)} />
      {s ? (
        <dl className="mb-8 grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl border border-border bg-card p-5 shadow-card sm:grid-cols-4 lg:grid-cols-6">
          <Spec label="vCPU" value={s.cpuCores} /><Spec label="RAM" value={`${s.ramGb} GB`} /><Spec label="Storage" value={`${s.storageGb} GB`} />
          <Spec label="Public IP" value={s.publicIp} mono /><Spec label="Private IP" value={s.privateIp} mono /><Spec label="Server ID" value={shortId(s.idServer)} mono />
        </dl>
      ) : (
        <p className="mb-8 flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground"><Lock className="size-3.5" aria-hidden />Server inventory details are restricted to Admin and Devops.</p>
      )}
      <Tabs id="server" label="Server sections" value={tab} onChange={setTab} tabs={[{ value: "metrics", label: "Metrics" }, { value: "applications", label: "Applications" }, { value: "thresholds", label: "Alert thresholds" }, { value: "alerts", label: "Alerts" }]} />
      <TabPanel id="server" value="metrics" active={tab === "metrics"}><MetricsPanel envId={envId} serverId={serverId} /></TabPanel>
      <TabPanel id="server" value="applications" active={tab === "applications"}><ApplicationsPanel serverId={serverId} /></TabPanel>
      <TabPanel id="server" value="thresholds" active={tab === "thresholds"}><ThresholdsPanel envId={envId} serverId={serverId} /></TabPanel>
      <TabPanel id="server" value="alerts" active={tab === "alerts"}><AlertsPanel envId={envId} projectId={projectId} serverId={serverId} /></TabPanel>
      {editing && s && <ServerFormDialog open onOpenChange={(o) => !o && setEditing(false)} envId={envId} server={s} />}
      <ConfirmDialog open={deleting} onOpenChange={setDeleting} title="Delete server?" destructive confirmLabel="Delete server" loading={remove.isPending}
        description="This permanently deletes the server with its applications, metrics and alerts." onConfirm={() => remove.mutate()} />
    </>
  );
}
