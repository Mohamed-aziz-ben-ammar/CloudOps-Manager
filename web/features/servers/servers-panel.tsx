"use client";
import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Server as ServerIcon, Trash2 } from "lucide-react";
import { serversApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { notifyError, notifySuccess } from "@/lib/notify";
import { shortId } from "@/lib/labels";
import { SERVER_STATUSES, type Server } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Select } from "@/components/ui/form";
import { RowActions } from "@/components/ui/row-actions";
import { SearchInput } from "@/components/ui/search-input";
import { ServerStatusBadge } from "@/components/ui/status";
import { ServerFormDialog } from "./server-form-dialog";

export const serverHref = (projectId: string, envId: string, serverId: string, tab?: string) =>
  `/projects/${projectId}/environments/${envId}/servers/${serverId}${tab ? `?tab=${tab}` : ""}`;

/** Server inventory of one environment (search, status filter, sorting, CRUD). */
export function ServersPanel({ envId, projectId, writable }: { envId: string; projectId: string; writable: boolean }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [editing, setEditing] = React.useState<Server | null>(null);
  const [deleting, setDeleting] = React.useState<Server | null>(null);
  // The servers endpoint is not paginated or searchable: filtering below happens on the full list.
  const query = useQuery({ queryKey: qk.servers.list(envId), queryFn: () => serversApi.list(envId) });

  const remove = useMutation({
    mutationFn: (s: Server) => serversApi.remove(envId, s.idServer),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.servers.list(envId) });
      await queryClient.invalidateQueries({ queryKey: ["environments"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      notifySuccess("Server deleted");
      setDeleting(null);
    },
    onError: notifyError,
  });

  const term = search.trim().toLowerCase();
  const rows = (query.data ?? []).filter((s) => (!status || s.status === status) && (!term || [s.provider, s.region, s.publicIp, s.privateIp, s.idServer].some((v) => v.toLowerCase().includes(term))));

  const columns: Column<Server>[] = [
    { key: "server", header: "Server", sort: (s) => `${s.provider} ${s.region}`, cell: (s) => (
      <div><Link href={serverHref(projectId, envId, s.idServer)} className="font-medium hover:text-primary hover:underline">{s.provider} · {s.region}</Link><p className="font-mono text-xs text-muted-foreground">{shortId(s.idServer)}</p></div>) },
    { key: "status", header: "Status", sort: (s) => s.status, cell: (s) => <ServerStatusBadge status={s.status} /> },
    { key: "cpu", header: "vCPU", sort: (s) => s.cpuCores, cell: (s) => <span className="tabular-nums">{s.cpuCores}</span> },
    { key: "ram", header: "RAM", sort: (s) => s.ramGb, cell: (s) => <span className="tabular-nums">{s.ramGb} GB</span> },
    { key: "disk", header: "Storage", sort: (s) => s.storageGb, cell: (s) => <span className="tabular-nums">{s.storageGb} GB</span> },
    { key: "pub", header: "Public IP", cell: (s) => <span className="font-mono text-xs">{s.publicIp}</span> },
    { key: "priv", header: "Private IP", cell: (s) => <span className="font-mono text-xs">{s.privateIp}</span> },
    ...(writable ? [{ key: "actions", header: "", className: "w-12 text-right", cell: (s: Server) => (
      <RowActions label={`Actions for ${s.provider} ${s.region}`} actions={[
        { label: "Edit", icon: Pencil, onSelect: () => setEditing(s) }, { label: "Delete", icon: Trash2, destructive: true, onSelect: () => setDeleting(s) }]} />) }] : []),
  ];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search provider, region, IP…" label="Search servers" className="w-full sm:w-72" />
        <div className="w-44"><label htmlFor="server-status-filter" className="sr-only">Filter by status</label>
          <Select id="server-status-filter" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{SERVER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
        {writable && <Button className="sm:ml-auto" onClick={() => setCreating(true)}><Plus /> Add server</Button>}
      </div>
      {query.isError ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : (
        <DataTable<Server> caption="Servers" columns={columns} rows={rows} loading={!query.data} rowKey={(s) => s.idServer}
          empty={<EmptyState icon={ServerIcon} title={query.data?.length ? "No servers match your filters" : "No servers in this environment"}
            description={query.data?.length ? "Try a different search or status." : "Register a server to start collecting metrics and applications."}
            action={writable && !query.data?.length ? <Button onClick={() => setCreating(true)}><Plus /> Add server</Button> : undefined} />} />
      )}
      {creating && <ServerFormDialog open onOpenChange={(o) => !o && setCreating(false)} envId={envId} />}
      {editing && <ServerFormDialog open onOpenChange={(o) => !o && setEditing(null)} envId={envId} server={editing} />}
      <ConfirmDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)} title="Delete server?" destructive confirmLabel="Delete server" loading={remove.isPending}
        description={<>This permanently deletes <strong className="text-foreground">{deleting?.provider} · {deleting?.region}</strong> with its applications, metrics and alerts.</>}
        onConfirm={() => deleting && remove.mutate(deleting)} />
    </>
  );
}
