import type { AlertSeverity } from "./api/types";

export const alertTypeLabel = (type: string): string =>
  ({ HighCPU: "High CPU", HighMemory: "High memory", HighDisk: "High disk" })[type] ?? type;

export const severityRank: Record<AlertSeverity, number> = { Critical: 0, Warning: 1, Info: 2 };

export const shortId = (id: string) => id.slice(0, 8);
