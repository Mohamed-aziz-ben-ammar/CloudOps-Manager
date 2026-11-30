"use client";
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { PageHeader, ErrorState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { dashboardApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import type { DashboardFilterValue, DashboardRange } from "@/lib/api/types";
import { FilterBar } from "./filter-bar";
import { RangeSelector } from "./range-selector";
import { KpiGrid } from "./kpi-grid";
import { MetricsChart } from "./metrics-chart";
import { AlertsOverview } from "./alerts-overview";

const REFRESH_MS = 60_000;

export function DashboardView() {
  const [filter, setFilter] = React.useState<DashboardFilterValue>({});
  const [range, setRange] = React.useState<DashboardRange>("24h");

  const filters = useQuery({ queryKey: qk.dashboard.filters, queryFn: dashboardApi.filters });
  const summary = useQuery({ queryKey: qk.dashboard.summary(filter), queryFn: () => dashboardApi.summary(filter), refetchInterval: REFRESH_MS });
  const metrics = useQuery({ queryKey: qk.dashboard.metrics(filter, range), queryFn: () => dashboardApi.metrics(filter, range), refetchInterval: REFRESH_MS, placeholderData: (prev) => prev });

  const refreshing = summary.isFetching || metrics.isFetching;
  const updated = Math.max(summary.dataUpdatedAt, metrics.dataUpdatedAt);

  function refresh() {
    void summary.refetch();
    void metrics.refetch();
  }

  return (
    <>
      <PageHeader
        title="Overview"
        description="Health and utilisation across your projects, environments and servers."
        actions={
          <>
            <FilterBar filters={filters.data} value={filter} onChange={setFilter} />
            <Button variant="secondary" size="icon" onClick={refresh} aria-label="Refresh dashboard" disabled={refreshing}>
              <RefreshCw className={refreshing ? "animate-spin" : undefined} />
            </Button>
          </>
        }
      />

      {summary.isError ? <ErrorState error={summary.error} onRetry={() => void summary.refetch()} /> : <KpiGrid summary={summary.data} />}

      <section aria-labelledby="utilisation-heading" className="mt-10">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="utilisation-heading" className="text-lg font-semibold tracking-tight">Resource utilisation</h2>
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {updated > 0 ? `Updated ${new Date(updated).toLocaleTimeString()} · refreshes every minute` : "Loading…"}
            </p>
          </div>
          <RangeSelector value={range} onChange={setRange} />
        </div>
        {metrics.isError ? (
          <ErrorState error={metrics.error} onRetry={() => void metrics.refetch()} />
        ) : !metrics.data ? (
          <div className="grid gap-4 xl:grid-cols-2" role="status" aria-label="Loading charts">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-[340px]" />)}
          </div>
        ) : (
          <div className={`grid gap-4 xl:grid-cols-2 ${metrics.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
            <MetricsChart metrics={metrics.data} metricKey="cpu" />
            <MetricsChart metrics={metrics.data} metricKey="memory" />
            <div className="xl:col-span-2"><MetricsChart metrics={metrics.data} metricKey="disk" /></div>
          </div>
        )}
      </section>

      <section aria-label="Alerts" className="mt-10">
        <AlertsOverview filters={filters.data} scope={filter} activeTotal={summary.data?.counters.alerts.active} />
      </section>
    </>
  );
}
