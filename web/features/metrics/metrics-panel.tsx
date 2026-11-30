"use client";
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useReducedMotion } from "motion/react";
import { Activity, Plus } from "lucide-react";
import { metricsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { can } from "@/lib/permissions";
import { formatDateTime, formatPercent } from "@/lib/utils";
import { formatTick, formatTooltipTime } from "@/lib/chart";
import type { DashboardRange, Metric } from "@/lib/api/types";
import { useAuth } from "@/components/layout/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { Skeleton } from "@/components/ui/skeleton";
import { RangeSelector } from "@/features/dashboard/range-selector";
import { RecordMetricDialog } from "./record-metric-dialog";

const SERIES = [
  { key: "cpuUsage", label: "CPU", color: "var(--chart-cpu)" },
  { key: "memoryUsage", label: "Memory", color: "var(--chart-memory)" },
  { key: "diskUsage", label: "Disk", color: "var(--chart-disk)" },
] as const;
const RANGE_MS: Record<DashboardRange, number> = { "1h": 3_600_000, "6h": 21_600_000, "24h": 86_400_000, "7d": 604_800_000 };
const LIMIT = 100; // the API caps a page at 100 samples

function LatestStrip({ envId, serverId }: { envId: string; serverId: string }) {
  const latest = useQuery({ queryKey: qk.metrics.latest(envId, serverId), queryFn: () => metricsApi.latest(envId, serverId), refetchInterval: 30_000 });
  if (latest.isLoading) return <div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /></div>;
  if (latest.isError) return <EmptyState icon={Activity} title="No metrics recorded yet" description="Once this server reports utilisation, the latest sample appears here." className="py-8" />;
  const m = latest.data!;
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-3">
        {SERIES.map((s) => {
          const value = m[s.key];
          return (
            <Card key={s.key} className="p-4">
              <div className="flex items-baseline justify-between"><p className="text-sm text-muted-foreground">{s.label}</p><p className="text-2xl font-semibold tabular-nums">{formatPercent(value)}</p></div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${s.label} at ${formatPercent(value)}`}>
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: s.color }} />
              </div>
            </Card>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Latest sample · <time dateTime={m.timestamp}>{formatDateTime(m.timestamp)}</time></p>
    </div>
  );
}

function HistoryTooltip({ active, payload, range }: { active?: boolean; payload?: { payload: Metric & { t: number } }[]; range: string }) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-pop">
      <p className="mb-1.5 font-medium">{formatTooltipTime(p.t, range)}</p>
      {SERIES.map((s) => <p key={s.key} className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: s.color }} />{s.label}<span className="ml-auto pl-4 font-semibold tabular-nums">{formatPercent(p[s.key])}</span></p>)}
    </div>
  );
}

export function MetricsPanel({ envId, serverId }: { envId: string; serverId: string }) {
  const { role } = useAuth();
  const reduce = useReducedMotion();
  const [range, setRange] = React.useState<DashboardRange>("24h");
  const [recording, setRecording] = React.useState(false);

  const history = useQuery({
    queryKey: qk.metrics.list(envId, serverId, { range }),
    // The window is computed at fetch time so the render stays pure.
    queryFn: () => metricsApi.list(envId, serverId, { from: new Date(Date.now() - RANGE_MS[range]).toISOString(), page: 1, limit: LIMIT }),
    placeholderData: (prev) => prev,
    refetchInterval: 60_000,
  });

  const points = React.useMemo(() => (history.data?.items ?? []).map((m) => ({ ...m, t: Date.parse(m.timestamp) })).sort((a, b) => a.t - b.t), [history.data]);
  const recent = [...points].reverse().slice(0, 10);

  const columns: Column<Metric & { t: number }>[] = [
    { key: "time", header: "Time", cell: (m) => <time dateTime={m.timestamp}>{formatDateTime(m.timestamp)}</time> },
    ...SERIES.map((s) => ({ key: s.key, header: s.label, cell: (m: Metric & { t: number }) => <span className="tabular-nums">{formatPercent(m[s.key])}</span> })),
  ];

  return (
    <div className="space-y-8">
      <section aria-label="Latest sample"><LatestStrip envId={envId} serverId={serverId} /></section>
      <section aria-labelledby="history-title">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div><h3 id="history-title" className="text-sm font-semibold">Sample history</h3>
            <p className="text-xs text-muted-foreground">{history.data ? `Showing the latest ${points.length} of ${history.data.total} samples in this range` : "Loading…"}</p></div>
          <div className="flex items-center gap-2">
            <RangeSelector value={range} onChange={setRange} />
            {can(role, "metric.record") && <Button variant="secondary" size="sm" onClick={() => setRecording(true)}><Plus /> Record sample</Button>}
          </div>
        </div>
        {history.isError ? <ErrorState error={history.error} onRetry={() => void history.refetch()} /> : !history.data ? <Skeleton className="h-72" /> : points.length === 0 ? (
          <EmptyState icon={Activity} title="No samples in this range" description="Try a longer range, or record a sample." />
        ) : (
          <>
            <Card>
              <CardHeader><div><CardTitle>Utilisation</CardTitle><CardDescription>Raw samples, no aggregation</CardDescription></div>
                <div className="flex gap-4 text-xs text-muted-foreground" aria-hidden>{SERIES.map((s) => <span key={s.key} className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: s.color }} />{s.label}</span>)}</div></CardHeader>
              <CardContent className="pt-4">
                <div className="h-64 w-full" role="img" aria-label={`CPU, memory and disk utilisation over the last ${range}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={points} margin={{ top: 6, right: 8, bottom: 0, left: -12 }}>
                      <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                      <XAxis dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={(t: number) => formatTick(t, range)} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} minTickGap={48} />
                      <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v: number) => `${v}%`} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={48} />
                      <Tooltip content={<HistoryTooltip range={range} />} cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }} />
                      {SERIES.map((s) => <Line key={s.key} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2} dot={points.length < 25} activeDot={{ r: 4 }} isAnimationActive={!reduce} animationDuration={600} />)}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <h3 className="mb-3 mt-6 text-sm font-semibold">Most recent samples</h3>
            <DataTable caption="Most recent metric samples" columns={columns} rows={recent} rowKey={(m) => m.idMetric} />
          </>
        )}
      </section>
      {recording && <RecordMetricDialog onClose={() => setRecording(false)} envId={envId} serverId={serverId} />}
    </div>
  );
}
