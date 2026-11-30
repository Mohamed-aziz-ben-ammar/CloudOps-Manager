"use client";
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Boxes } from "lucide-react";
import { serversApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { shortId } from "@/lib/labels";
import { EmptyState, ErrorState, PageHeader } from "@/components/ui/feedback";
import { Field, Select } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useEnvironmentTree } from "@/features/environments/use-environment-tree";
import { ApplicationsPanel } from "./applications-panel";

/** Applications live under a server, so the page walks project → environment → server. */
export function ApplicationsView() {
  const { tree, isLoading, error, refetch } = useEnvironmentTree();
  const [sel, setSel] = React.useState<{ project?: string; env?: string; server?: string }>({});

  const projects = tree.filter((p) => p.environments.length > 0);
  const project = projects.find((p) => p.idProject === sel.project) ?? projects[0];
  const env = project?.environments.find((e) => e.idEnv === sel.env) ?? project?.environments[0];
  const servers = useQuery({ queryKey: qk.servers.list(env?.idEnv ?? ""), queryFn: () => serversApi.list(env!.idEnv), enabled: !!env });
  const server = servers.data?.find((s) => s.idServer === sel.server) ?? servers.data?.[0];

  return (
    <>
      <PageHeader title="Applications" description="Services deployed on a server. Choose where to look." />
      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading ? <Skeleton className="h-64" /> : !project || !env ? (
        <EmptyState icon={Boxes} title="Nothing to show yet" description="Create a project with an environment and a server to manage its applications." />
      ) : (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-3">
            <Field label="Project" htmlFor="app-project"><Select id="app-project" value={project.idProject} onChange={(e) => setSel({ project: e.target.value })}>{projects.map((p) => <option key={p.idProject} value={p.idProject}>{p.name}</option>)}</Select></Field>
            <Field label="Environment" htmlFor="app-env"><Select id="app-env" value={env.idEnv} onChange={(e) => setSel({ project: project.idProject, env: e.target.value })}>{project.environments.map((e) => <option key={e.idEnv} value={e.idEnv}>{e.name}</option>)}</Select></Field>
            <Field label="Server" htmlFor="app-server"><Select id="app-server" value={server?.idServer ?? ""} disabled={!servers.data?.length} onChange={(e) => setSel({ project: project.idProject, env: env.idEnv, server: e.target.value })}>
              {servers.data?.map((s) => <option key={s.idServer} value={s.idServer}>{s.provider} · {s.region} · {shortId(s.idServer)}</option>)}</Select></Field>
          </div>
          {servers.isError ? <ErrorState error={servers.error} onRetry={() => void servers.refetch()} /> : servers.isLoading ? <Skeleton className="h-48" /> : !server ? (
            <EmptyState icon={Boxes} title="No servers in this environment" description="Register a server first, then add its applications." />
          ) : <ApplicationsPanel key={server.idServer} serverId={server.idServer} />}
        </>
      )}
    </>
  );
}
