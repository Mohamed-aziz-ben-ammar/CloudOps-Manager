"use client";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Boxes, Pencil, Plus, Trash2 } from "lucide-react";
import { applicationsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { can } from "@/lib/permissions";
import { notifyError, notifySuccess } from "@/lib/notify";
import { APP_STATUSES, type AppStatus, type Application } from "@/lib/api/types";
import { useDebouncedValue } from "@/hooks/use-debounce";
import { useAuth } from "@/components/layout/auth-context";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, Pagination, type Column } from "@/components/ui/data-table";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Select } from "@/components/ui/form";
import { RowActions } from "@/components/ui/row-actions";
import { SearchInput } from "@/components/ui/search-input";
import { AppStatusBadge } from "@/components/ui/status";
import { ApplicationFormDialog } from "./application-form-dialog";

const LIMIT = 10;

export function ApplicationsPanel({ serverId }: { serverId: string }) {
  const { role } = useAuth();
  const writable = can(role, "application.write");
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState<AppStatus | "">("");
  const [page, setPage] = React.useState(1);
  const [creating, setCreating] = React.useState(false);
  const [editing, setEditing] = React.useState<Application | null>(null);
  const [deleting, setDeleting] = React.useState<Application | null>(null);
  const debounced = useDebouncedValue(search.trim());

  const params = { page, limit: LIMIT, search: debounced || undefined, status: status || undefined };
  const query = useQuery({ queryKey: qk.applications.list(serverId, params), queryFn: () => applicationsApi.list(serverId, params), placeholderData: (prev) => prev });

  const remove = useMutation({
    mutationFn: (a: Application) => applicationsApi.remove(serverId, a.idApp),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.applications.server(serverId) });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      notifySuccess("Application deleted");
      setDeleting(null);
    },
    onError: notifyError,
  });

  const columns: Column<Application>[] = [
    { key: "name", header: "Application", sort: (a) => a.name, cell: (a) => <span className="font-medium">{a.name}</span> },
    { key: "version", header: "Version", sort: (a) => a.version, cell: (a) => <span className="font-mono text-xs">{a.version}</span> },
    { key: "status", header: "Status", sort: (a) => a.status, cell: (a) => <AppStatusBadge status={a.status} /> },
    ...(writable ? [{ key: "actions", header: "", className: "w-12 text-right", cell: (a: Application) => (
      <RowActions label={`Actions for ${a.name}`} actions={[{ label: "Edit", icon: Pencil, onSelect: () => setEditing(a) }, { label: "Delete", icon: Trash2, destructive: true, onSelect: () => setDeleting(a) }]} />) }] : []),
  ];
  const filtered = !!(debounced || status);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search applications…" label="Search applications" className="w-full sm:w-72" />
        <div className="w-44"><label htmlFor="app-status-filter" className="sr-only">Filter by status</label>
          <Select id="app-status-filter" value={status} onChange={(e) => { setStatus(e.target.value as AppStatus | ""); setPage(1); }}><option value="">All statuses</option>{APP_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
        {writable && <Button className="sm:ml-auto" onClick={() => setCreating(true)}><Plus /> Add application</Button>}
      </div>
      {query.isError ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : (
        <div className={query.isPlaceholderData ? "opacity-60 transition-opacity" : undefined}>
          <DataTable<Application> caption="Applications" columns={columns} rows={query.data?.items ?? []} loading={!query.data} rowKey={(a) => a.idApp}
            empty={<EmptyState icon={Boxes} title={filtered ? "No applications match your filters" : "No applications on this server"} description={filtered ? "Try a different search or status." : "Add the services that run on this server."}
              action={writable && !filtered ? <Button onClick={() => setCreating(true)}><Plus /> Add application</Button> : undefined} />} />
          {query.data && <Pagination page={query.data.page} totalPages={query.data.totalPages} total={query.data.total} limit={query.data.limit} onPageChange={setPage} />}
        </div>
      )}
      {creating && <ApplicationFormDialog onClose={() => setCreating(false)} serverId={serverId} />}
      {editing && <ApplicationFormDialog onClose={() => setEditing(null)} serverId={serverId} application={editing} />}
      <ConfirmDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)} title="Delete application?" destructive confirmLabel="Delete application" loading={remove.isPending}
        description={<><strong className="text-foreground">{deleting?.name}</strong> {deleting?.version} will be removed from this server.</>} onConfirm={() => deleting && remove.mutate(deleting)} />
    </>
  );
}
