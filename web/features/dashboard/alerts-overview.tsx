"use client";
import * as React from "react";
import Link from "next/link";
import { useQueries } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SeverityBadge } from "@/components/ui/status";
import { EmptyState } from "@/components/ui/feedback";
import { alertsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { alertTypeLabel, severityRank, shortId } from "@/lib/labels";
import { formatRelative } from "@/lib/utils";
import type { Alert, DashboardFilters } from "@/lib/api/types";

const MAX_ENVIRONMENTS = 20; // keeps the fan-out bounded: the API has no cross-environment alert list
const SHOW = 8;

interface Props { filters: DashboardFilters | undefined; scope: { projectId?: string; environmentId?: string }; activeTotal: number | undefined }

export function AlertsOverview({ filters, scope, activeTotal }: Props) {
  // The backend lists alerts per environment only, so we query each environment in the selected scope.
  const envs = React.useMemo(() => {
    const all = (filters?.projects ?? []).flatMap((p) => p.environments.map((e) => ({ envId: e.idEnv, projectId: p.idProject, envName: e.name, projectName: p.name })));
    return all.filter((e) => (scope.environmentId ? e.envId === scope.environmentId : scope.projectId ? e.projectId === scope.projectId : true));
  }, [filters, scope.environmentId, scope.projectId]);
  const queried = envs.slice(0, MAX_ENVIRONMENTS);

  const results = useQueries({
    queries: queried.map((e) => ({
      queryKey: qk.alerts.list(e.envId, { status: "Active", limit: 10, source: "dashboard" }),
      queryFn: () => alertsApi.list(e.envId, { status: "Active", limit: 10 }),
      refetchInterval: 60_000,
    })),
  });

  const loading = !filters || results.some((r) => r.isLoading);
  // Anchor relative times to the newest fetch so the render stays pure.
  const now = Math.max(0, ...results.map((r) => r.dataUpdatedAt));
  const rows = results
    .flatMap((r, i) => (r.data?.items ?? []).map((alert) => ({ alert, env: queried[i] })))
    .sort((a, b) => severityRank[a.alert.severity] - severityRank[b.alert.severity] || b.alert.createdAt.localeCompare(a.alert.createdAt))
    .slice(0, SHOW);

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Active alerts</CardTitle>
          <CardDescription>
            {activeTotal === undefined ? "Loading…" : `${activeTotal} active · most severe first`}
            {envs.length > MAX_ENVIRONMENTS && ` · first ${MAX_ENVIRONMENTS} environments`}
          </CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm"><Link href="/alerts">All alerts <ArrowRight /></Link></Button>
      </CardHeader>
      <CardContent className="pt-3">
        {loading ? (
          <div className="space-y-3" role="status" aria-label="Loading alerts">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="All clear" description="There are no active alerts in this scope." className="py-8" />
        ) : (
          <ul className="divide-y divide-border">
            {rows.map(({ alert, env }) => (
              <AlertRow key={alert.idAlert} alert={alert} now={now} href={`/alerts?project=${env.projectId}&env=${env.envId}&alert=${alert.idAlert}`} context={`${env.projectName} · ${env.envName}`} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function AlertRow({ alert, href, context, now }: { alert: Alert; href: string; context: string; now: number }) {
  return (
    <li>
      <Link href={href} className="-mx-2 flex items-start gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-muted/60">
        <SeverityBadge severity={alert.severity} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{alertTypeLabel(alert.type)} <span className="font-normal text-muted-foreground">· {context}</span></p>
          <p className="truncate text-xs text-muted-foreground">{alert.message}</p>
        </div>
        <div className="shrink-0 text-right text-xs text-muted-foreground">
          <p>{formatRelative(alert.createdAt, now)}</p>
          <p className="font-mono">{shortId(alert.serverId)}</p>
        </div>
      </Link>
    </li>
  );
}
