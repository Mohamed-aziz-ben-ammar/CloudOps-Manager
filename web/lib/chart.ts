import type { DashboardMetrics } from "./api/types";

export type MetricKey = "cpu" | "memory" | "disk";
export interface ChartPoint { t: number; avg: number | null; max: number | null; samples: number }

/**
 * Turns the backend series into a continuous timeline. The API omits buckets without samples (it does
 * not zero-fill), so missing buckets become null points: the chart shows an honest gap instead of a line
 * drawn across missing data. Buckets are aligned on multiples of bucketSeconds since the epoch (date_bin).
 */
export function buildPoints(metrics: DashboardMetrics, key: MetricKey): ChartPoint[] {
  return metrics.series
    .map((bucket) => ({
      t: Date.parse(bucket.timestamp),
      avg: bucket[key].avg,
      max: bucket[key].max,
      samples: bucket.samples,
    }))
    .sort((a, b) => a.t - b.t);
}

const hm = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });
const dayHm = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const day = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

export const formatTick = (t: number, range: string) => (range === "7d" ? day.format(t) : hm.format(t));
export const formatTooltipTime = (t: number, range: string) => (range === "7d" || range === "24h" ? dayHm.format(t) : hm.format(t));
