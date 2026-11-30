// Mirrors the NestJS/Prisma contracts (api/prisma/schema.prisma and the controllers' return shapes).
export const ROLES = ["Admin", "Devops", "Viewer"] as const;
export type Role = (typeof ROLES)[number];
export const ENV_NAMES = ["Development", "Staging", "Production"] as const;
export type EnvName = (typeof ENV_NAMES)[number];
export const SERVER_STATUSES = ["Running", "Stopped", "Maintenance"] as const;
export type ServerStatus = (typeof SERVER_STATUSES)[number];
export const APP_STATUSES = ["Deployed", "Failed", "Building"] as const;
export type AppStatus = (typeof APP_STATUSES)[number];
export const ALERT_SEVERITIES = ["Critical", "Warning", "Info"] as const;
export type AlertSeverity = (typeof ALERT_SEVERITIES)[number];
export const ALERT_STATUSES = ["Active", "Resolved"] as const;
export type AlertStatus = (typeof ALERT_STATUSES)[number];
export const ALERT_TYPES = ["HighCPU", "HighMemory", "HighDisk"] as const;
export type AlertType = (typeof ALERT_TYPES)[number];

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface Project {
  idProject: string;
  name: string;
  description: string | null;
  createdAt: string;
  _count?: { environments: number; teamAssignments: number };
}

export interface Environment {
  idEnv: string;
  name: EnvName;
  projectId: string;
  _count?: { servers: number };
}

export interface ProjectDetail extends Project {
  environments: Environment[];
}

export interface Server {
  idServer: string;
  provider: string;
  region: string;
  cpuCores: number;
  ramGb: number;
  storageGb: number;
  publicIp: string;
  privateIp: string;
  status: ServerStatus;
  envId: string;
}

export interface Application {
  idApp: string;
  name: string;
  version: string;
  status: AppStatus;
  serverId: string;
}

export interface Metric {
  idMetric: string;
  timestamp: string;
  cpuUsage: number;
  memoryUsage: number;
  diskUsage: number;
  serverId: string;
}

export interface Alert {
  idAlert: string;
  type: string;
  severity: AlertSeverity;
  message: string;
  status: AlertStatus;
  isConfigurable: boolean;
  createdAt: string;
  resolvedAt: string | null;
  serverId: string;
}

export interface TeamMember {
  idTeamAssign: string;
  joinedAt: string;
  userId: string;
  projectId: string;
  user: { idUser: string; email: string; fullName: string; role: Role };
}

export interface UserSummary {
  idUser: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface ThresholdView {
  warning: number | null;
  critical: number | null;
  source: "custom" | "default";
}
export interface ServerThresholds {
  serverId: string;
  cpu: ThresholdView;
  memory: ThresholdView;
  disk: ThresholdView;
}
export type ThresholdKey = "cpu" | "memory" | "disk";

export interface DashboardFilterValue {
  projectId?: string;
  environmentId?: string;
}
export interface DashboardSummary {
  filters: { projectId: string | null; environmentId: string | null };
  counters: {
    projects: number;
    environments: number;
    servers: { total: number; running: number; stopped: number; maintenance: number };
    applications: { total: number; deployed: number; failed: number; building: number };
    alerts: { active: number; critical: number; warning: number; info: number };
  };
}
export const DASHBOARD_RANGES = ["1h", "6h", "24h", "7d"] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];
export interface MetricBucket {
  timestamp: string;
  cpu: { avg: number; max: number };
  memory: { avg: number; max: number };
  disk: { avg: number; max: number };
  samples: number;
}
export interface DashboardMetrics {
  filters: { projectId: string | null; environmentId: string | null };
  range: DashboardRange;
  from: string;
  to: string;
  bucketSeconds: number;
  serverCount: number;
  series: MetricBucket[];
}
export interface DashboardFilters {
  projects: { idProject: string; name: string; environments: { idEnv: string; name: EnvName }[] }[];
}

/** Normalised page: the backend uses three different list envelopes, see endpoints.ts. */
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
