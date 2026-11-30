"use client";
import * as React from "react";
import Link from "next/link";
import { useQueries } from "@tanstack/react-query";
import { Server as ServerIcon } from "lucide-react";
import { serversApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { shortId } from "@/lib/labels";
import { SERVER_STATUSES, type Server } from "@/lib/api/types";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState, ErrorState, PageHeader } from "@/components/ui/feedback";
import { Select } from "@/components/ui/form";
import { SearchInput } from "@/components/ui/search-input";
import { ServerStatusBadge } from "@/components/ui/status";
import { useEnvironmentTree } from "@/features/environments/use-environment-tree";
import { serverHref } from "./servers-panel";

interface Row extends Server { projectId: string; projectName: string; envName: string }

/** Cross-environment inventory. The API lists servers per environment, so this fans out one call per environment. */
export function ServersView() {
  const { tree, isLoading: treeLoading, error: treeError, refetch } = useEnvironmentTree();
  const envs = tree.flatMap((p) => p.environments.map((e) => ({ projectId: p.idProject, projectName: p.name, envId: e.idEnv, envName: e.name })));
  const results = useQueries({ queries: envs.map((e) => ({ queryKey: qk.servers.list(e.envId), queryFn: () => serversApi.list(e.envId) })) });
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("");

  const loading = treeLoading || results.some((r) => r.isLoading);
  const error = treeError ?? results.find((r) => r.error)?.error ?? null;
  const term = search.trim().toLowerCase();
  const rows: Row[] = results.flatMap((r, i) => (r.data ?? []).map((s) => ({ ...s, projectId: envs[i].projectId, projectName: envs[i].projectName, envName: envs[i].envName })))
    .filter((s) => (!status || s.status === status) && (!term || [s.provider, s.region, s.publicIp, s.privateIp, s.projectName, s.idServer].some((v) => v.toLowerCase().includes(term))));

  const columns: Column<Row>[] = [
    { key: "server", header: "Server", sort: (s) => `${s.provider} ${s.region}`, cell: (s) => <div><Link href={serverHref(s.projectId, s.envId, s.idServer)} className="font-medium hover:text-primary hover:underline">{s.provider} · {s.region}</Link><p className="font-mono text-xs text-muted-foreground">{shortId(s.idServer)}</p></div> },
    { key: "project", header: "Project", sort: (s) => s.projectName, cell: (s) => <Link href={`/projects/${s.projectId}`} className="hover:underline">{s.projectName}</Link> },
    { key: "env", header: "Environment", sort: (s) => s.envName, cell: (s) => <Link href={`/projects/${s.projectId}/environments/${s.envId}`} className="hover:underline">{s.envName}</Link> },
    { key: "status", header: "Status", sort: (s) => s.status, cell: (s) => <ServerStatusBadge status={s.status} /> },
    { key: "cpu", header: "vCPU", sort: (s) => s.cpuCores, cell: (s) => <span className="tabular-nums">{s.cpuCores}</span> },
    { key: "ram", header: "RAM", sort: (s) => s.ramGb, cell: (s) => <span className="tabular-nums">{s.ramGb} GB</span> },
    { key: "ip", header: "Public IP", cell: (s) => <span className="font-mono text-xs">{s.publicIp}</span> },
  ];

  return (
    <>
      <PageHeader title="Servers" description="Infrastructure inventory across all environments. Add or edit servers from an environment page." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search provider, region, IP, project…" label="Search servers" className="w-full sm:w-80" />
        <div className="w-44"><label htmlFor="all-servers-status" className="sr-only">Filter by status</label>
          <Select id="all-servers-status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{SERVER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
      </div>
      {error ? <ErrorState error={error} onRetry={refetch} /> : (
        <DataTable<Row> caption="All servers" columns={columns} rows={rows} loading={loading} rowKey={(s) => s.idServer}
          empty={<EmptyState icon={ServerIcon} title={search || status ? "No servers match your filters" : "No servers registered"} description={search || status ? "Try a different search or status." : "Open an environment to register its first server."} />} />
      )}
    </>
  );
}
