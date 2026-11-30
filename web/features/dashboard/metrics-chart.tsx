"use client";
import * as React from "react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useReducedMotion } from "motion/react";
import { Activity } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { buildPoints, formatTick, formatTooltipTime, type ChartPoint, type MetricKey } from "@/lib/chart";
import { formatPercent } from "@/lib/utils";
import type { DashboardMetrics } from "@/lib/api/types";

const META: Record<MetricKey, { title: string; color: string }> = {
  cpu: { title: "CPU utilization", color: "var(--chart-cpu)" },
  memory: { title: "Memory utilization", color: "var(--chart-memory)" },
  disk: { title: "Disk utilization", color: "var(--chart-disk)" },
};

function ChartTooltip({ active, payload, range, color }: { active?: boolean; payload?: { payload: ChartPoint }[]; range: string; color: string }) {
  const point = payload?.[0]?.payload;
  if (!active || !point || point.avg === null || point.max === null) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-pop">
      <p className="mb-1.5 font-medium">{formatTooltipTime(point.t, range)}</p>
      <p className="flex items-center gap-2"><span className="h-0.5 w-3 rounded" style={{ background: color }} />Average <span className="ml-auto pl-4 font-semibold tabular-nums">{formatPercent(point.avg)}</span></p>
      <p className="flex items-center gap-2"><span className="h-0 w-3 border-t-2 border-dashed" style={{ borderColor: color }} />Maximum <span className="ml-auto pl-4 font-semibold tabular-nums">{formatPercent(point.max)}</span></p>
      <p className="mt-1 text-muted-foreground">{point.samples} sample{point.samples === 1 ? "" : "s"}</p>
    </div>
  );
}

export function MetricsChart({ metrics, metricKey }: { metrics: DashboardMetrics; metricKey: MetricKey }) {
  const reduce = useReducedMotion();
  const { title, color } = META[metricKey];
  const points = React.useMemo(() => buildPoints(metrics, metricKey), [metrics, metricKey]);
  const real = points.filter((p) => p.avg !== null);
  const latest = real.at(-1);
  const peak = real.length ? Math.max(...real.map((p) => p.max ?? 0)) : null;
  const gradientId = `grad-${metricKey}`;

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>Average and maximum across {metrics.serverCount} server{metrics.serverCount === 1 ? "" : "s"}</CardDescription>
        </div>
        {latest && peak !== null && (
          <dl className="flex gap-5 text-right">
            <div><dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Latest avg</dt><dd className="text-lg font-semibold tabular-nums">{formatPercent(latest.avg ?? 0)}</dd></div>
            <div><dt className="text-[11px] uppercase tracking-wide text-muted-foreground">Peak</dt><dd className="text-lg font-semibold tabular-nums">{formatPercent(peak)}</dd></div>
          </dl>
        )}
      </CardHeader>
      <CardContent className="pt-4">
        {real.length === 0 ? (
          <EmptyState icon={Activity} title="No samples in this range" description={metrics.serverCount === 0 ? "There are no servers in the selected scope." : "No metrics were recorded for these servers during this period."} className="py-10" />
        ) : (
          <figure aria-label={`${title} over the last ${metrics.range}`} className="m-0">
            <div className="mb-2 flex items-center gap-4 text-xs text-muted-foreground" aria-hidden>
              <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: color }} />Average</span>
              <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed" style={{ borderColor: color }} />Maximum</span>
            </div>
            <div className="h-56 w-full" aria-hidden>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={points} margin={{ top: 6, right: 8, bottom: 0, left: -12 }}>
                  <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={color} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={color} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={(t: number) => formatTick(t, metrics.range)} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} minTickGap={48} />
                  {/* Fixed 0–100 domain: these are percentages, a zoomed axis would exaggerate small changes. */}
                  <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v: number) => `${v}%`} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={48} />
                  <Tooltip content={<ChartTooltip range={metrics.range} color={color} />} cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }} />
                  <Area type="monotone" dataKey="avg" stroke={color} strokeWidth={2} fill={`url(#${gradientId})`} connectNulls={false} dot={false} activeDot={{ r: 4 }} isAnimationActive={!reduce} animationDuration={700} />
                  <Line type="monotone" dataKey="max" stroke={color} strokeWidth={1.5} strokeDasharray="4 3" strokeOpacity={0.75} connectNulls={false} dot={false} activeDot={false} isAnimationActive={!reduce} animationDuration={700} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <figcaption className="sr-only">
              Latest average {latest ? formatPercent(latest.avg ?? 0) : "unknown"}, peak {peak !== null ? formatPercent(peak) : "unknown"}.
            </figcaption>
          </figure>
        )}
      </CardContent>
    </Card>
  );
}
