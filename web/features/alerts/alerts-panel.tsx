"use client";
import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellOff, CheckCheck, Eye } from "lucide-react";
import { alertsApi, serversApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { can } from "@/lib/permissions";
import { alertTypeLabel, severityRank, shortId } from "@/lib/labels";
import { formatDateTime, formatRelative } from "@/lib/utils";
import { notifyError, notifySuccess } from "@/lib/notify";
import { ALERT_SEVERITIES, ALERT_STATUSES, ALERT_TYPES, type Alert } from "@/lib/api/types";
import { useAuth } from "@/components/layout/auth-context";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, Pagination, type Column } from "@/components/ui/data-table";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Select } from "@/components/ui/form";
import { AlertStatusBadge, SeverityBadge } from "@/components/ui/status";

const LIMIT = 15;

interface Props {
  envId: string;
  projectId: string;
  /** Restrict to one server (server detail page). */
  serverId?: string;
  /** Opens this alert's details on mount (deep link from the dashboard). */
  initialAlertId?: string | null;
}

export function AlertsPanel({ envId, projectId, serverId, initialAlertId }: Props) {
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const [status, setStatus] = React.useState("");
  const [severity, setSeverity] = React.useState("");
  const [type, setType] = React.useState("");
  const [server, setServer] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [openId, setOpenId] = React.useState<string | null>(initialAlertId ?? null);
  const [resolving, setResolving] = React.useState<Alert | null>(null);

  const canReadServers = can(role, "server.read");
  const servers = useQuery({ queryKey: qk.servers.list(envId), queryFn: () => serversApi.list(envId), enabled: canReadServers && !serverId });

  const params = { serverId: serverId ?? (server || undefined), status: status || undefined, severity: severity || undefined, type: type || undefined, page, limit: LIMIT };
  const list = useQuery({ queryKey: qk.alerts.list(envId, params), queryFn: () => alertsApi.list(envId, params), placeholderData: (prev) => prev });

  const detail = useQuery({ queryKey: ["alerts", envId, "detail", openId], queryFn: () => alertsApi.get(envId, openId!), enabled: !!openId });

  const resolve = useMutation({
    mutationFn: (alert: Alert) => alertsApi.resolve(envId, alert.idAlert),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.alerts.env(envId) });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      notifySuccess("Alert resolved. It stays in the history.");
      setResolving(null);
    },
    onError: async (error) => {
      notifyError(error);
      await queryClient.invalidateQueries({ queryKey: qk.alerts.env(envId) });
      setResolving(null);
    },
  });

  const canResolve = can(role, "alert.resolve");
  const serverHref = (id: string) => `/projects/${projectId}/environments/${envId}/servers/${id}`;
  const filterSet = (fn: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement>) => { fn(e.target.value); setPage(1); };
  const filtered = !!(status || severity || type || server);

  const columns: Column<Alert>[] = [
    { key: "severity", header: "Severity", sort: (a) => severityRank[a.severity], cell: (a) => <SeverityBadge severity={a.severity} /> },
    { key: "status", header: "Status", sort: (a) => a.status, cell: (a) => <AlertStatusBadge status={a.status} /> },
    { key: "type", header: "Type", sort: (a) => a.type, cell: (a) => <span className="font-medium">{alertTypeLabel(a.type)}</span> },
    { key: "message", header: "Message", cell: (a) => <span className="line-clamp-2 max-w-md text-muted-foreground">{a.message}</span> },
    ...(serverId ? [] : [{ key: "server", header: "Server", cell: (a: Alert) => canReadServers
      ? <Link href={serverHref(a.serverId)} className="font-mono text-xs text-primary hover:underline">{shortId(a.serverId)}</Link>
      : <span className="font-mono text-xs">{shortId(a.serverId)}</span> }]),
    { key: "created", header: "Opened", sort: (a) => a.createdAt, cell: (a) => <time dateTime={a.createdAt} title={formatDateTime(a.createdAt)} className="text-muted-foreground">{formatRelative(a.createdAt)}</time> },
    { key: "resolved", header: "Resolved", sort: (a) => a.resolvedAt ?? "", cell: (a) => a.resolvedAt ? <time dateTime={a.resolvedAt} title={formatDateTime(a.resolvedAt)} className="text-muted-foreground">{formatRelative(a.resolvedAt)}</time> : <span className="text-muted-foreground/60">—</span> },
    { key: "actions", header: "", className: "w-24 text-right", cell: (a) => (
      <div className="flex justify-end gap-1">
        <Button variant="ghost" size="icon" aria-label="View alert details" onClick={() => setOpenId(a.idAlert)}><Eye /></Button>
        {canResolve && a.status === "Active" && <Button variant="ghost" size="icon" aria-label="Resolve alert" onClick={() => setResolving(a)}><CheckCheck /></Button>}
      </div>) },
  ];

  const opened = detail.data ?? list.data?.items.find((a) => a.idAlert === openId);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <FilterSelect label="Status" value={status} onChange={filterSet(setStatus)} options={ALERT_STATUSES} all="All statuses" />
        <FilterSelect label="Severity" value={severity} onChange={filterSet(setSeverity)} options={ALERT_SEVERITIES} all="All severities" />
        <FilterSelect label="Type" value={type} onChange={filterSet(setType)} options={ALERT_TYPES} all="All types" format={alertTypeLabel} />
        {!serverId && canReadServers && (
          <div className="w-44">
            <label htmlFor="alert-server" className="sr-only">Server</label>
            <Select id="alert-server" value={server} onChange={filterSet(setServer)}>
              <option value="">All servers</option>
              {(servers.data ?? []).map((s) => <option key={s.idServer} value={s.idServer}>{s.provider} · {s.region} · {shortId(s.idServer)}</option>)}
            </Select>
          </div>
        )}
        {filtered && <Button variant="ghost" size="sm" onClick={() => { setStatus(""); setSeverity(""); setType(""); setServer(""); setPage(1); }}>Clear filters</Button>}
      </div>

      {list.isError ? <ErrorState error={list.error} onRetry={() => void list.refetch()} /> : (
        <div className={list.isPlaceholderData ? "opacity-60 transition-opacity" : undefined}>
          <DataTable<Alert> caption="Alerts" columns={columns} rows={list.data?.items ?? []} loading={!list.data} rowKey={(a) => a.idAlert} onRowClick={(a) => setOpenId(a.idAlert)}
            empty={<EmptyState icon={BellOff} title={filtered ? "No alerts match these filters" : "No alerts in this scope"} description={filtered ? "Try clearing a filter." : "Alerts appear here when a server crosses a warning or critical threshold."} />} />
          {list.data && <Pagination page={list.data.page} totalPages={list.data.totalPages} total={list.data.total} limit={list.data.limit} onPageChange={setPage} />}
        </div>
      )}

      <Dialog open={!!openId} onOpenChange={(o) => !o && setOpenId(null)}>
        <DialogContent title="Alert details" description={opened ? alertTypeLabel(opened.type) : undefined}>
          {!opened ? (detail.isError ? <div className="mt-4"><ErrorState error={detail.error} /></div> : <p className="mt-6 text-sm text-muted-foreground">Loading…</p>) : (
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap gap-2"><SeverityBadge severity={opened.severity} /><AlertStatusBadge status={opened.status} /></div>
              <p className="rounded-lg bg-muted/60 p-3 text-sm">{opened.message}</p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Alert ID</dt><dd className="break-all font-mono text-xs">{opened.idAlert}</dd>
                <dt className="text-muted-foreground">Server</dt>
                <dd className="break-all font-mono text-xs">{canReadServers ? <Link href={serverHref(opened.serverId)} className="text-primary hover:underline">{opened.serverId}</Link> : opened.serverId}</dd>
                <dt className="text-muted-foreground">Opened</dt><dd>{formatDateTime(opened.createdAt)}</dd>
                <dt className="text-muted-foreground">Resolved</dt><dd>{opened.resolvedAt ? formatDateTime(opened.resolvedAt) : "Not resolved"}</dd>
              </dl>
              {canResolve && opened.status === "Active" && (
                <div className="flex justify-end pt-2"><Button onClick={() => setResolving(opened)}><CheckCheck /> Resolve alert</Button></div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!resolving} onOpenChange={(o) => !o && setResolving(null)} title="Resolve this alert?" confirmLabel="Resolve alert" loading={resolve.isPending}
        description={<>Marks <strong className="text-foreground">{resolving ? alertTypeLabel(resolving.type) : ""}</strong> as resolved. It remains in the alert history. If the metric is still above its threshold, a new alert will be raised on the next sample.</>}
        onConfirm={() => resolving && resolve.mutate(resolving)} />
    </>
  );
}

function FilterSelect({ label, value, onChange, options, all, format }: { label: string; value: string; onChange: React.ChangeEventHandler<HTMLSelectElement>; options: readonly string[]; all: string; format?: (v: string) => string }) {
  const id = `alert-filter-${label.toLowerCase()}`;
  return (
    <div className="w-40">
      <label htmlFor={id} className="sr-only">{label}</label>
      <Select id={id} value={value} onChange={onChange}>
        <option value="">{all}</option>
        {options.map((o) => <option key={o} value={o}>{format ? format(o) : o}</option>)}
      </Select>
    </div>
  );
}
