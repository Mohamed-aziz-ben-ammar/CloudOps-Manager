import { api } from "./client";
import type {
  Alert, Application, AppStatus, DashboardFilters, DashboardFilterValue, DashboardMetrics, DashboardRange,
  DashboardSummary, EnvName, Environment, Metric, Page, Project, ProjectDetail, Role, Server, ServerStatus,
  ServerThresholds, SessionUser, TeamMember, ThresholdKey, UserSummary,
} from "./types";

// ---- list envelope normalisers -------------------------------------------------------------
// projects:      { items, meta: { total, page, limit, totalPages } }
// alerts/metrics/users: { data, meta }
// applications:  { data, total, page, limit, totalPages }
// servers/environments/members: plain arrays
interface MetaEnvelope<T> { meta: { total: number; page: number; limit: number; totalPages: number }; items?: T[]; data?: T[] }
const fromMeta = <T,>(r: MetaEnvelope<T>): Page<T> => ({ items: r.items ?? r.data ?? [], ...r.meta });
interface FlatEnvelope<T> { data: T[]; total: number; page: number; limit: number; totalPages: number }
const fromFlat = <T,>(r: FlatEnvelope<T>): Page<T> => ({ items: r.data, total: r.total, page: r.page, limit: r.limit, totalPages: r.totalPages });

// ---- auth ------------------------------------------------------------------------------------
export const authApi = {
  login: (body: { email: string; password: string }) =>
    api<{ user: SessionUser }>("/auth/login", { method: "POST", body, skipAuthRedirect: true }),
  logout: () => api<{ ok: true }>("/auth/logout", { method: "POST", skipAuthRedirect: true }),
  session: () => api<{ user: SessionUser }>("/auth/session", { skipAuthRedirect: true }),
};

// ---- projects --------------------------------------------------------------------------------
export interface ProjectInput { name: string; description?: string }
export const projectsApi = {
  list: async (q: { page?: number; limit?: number; search?: string } = {}) =>
    fromMeta(await api<MetaEnvelope<Project>>("/projects", { query: q })),
  get: (id: string) => api<ProjectDetail>(`/projects/${id}`),
  create: (body: ProjectInput) => api<Project>("/projects", { method: "POST", body }),
  update: (id: string, body: Partial<ProjectInput>) => api<Project>(`/projects/${id}`, { method: "PATCH", body }),
  remove: (id: string) => api<Project>(`/projects/${id}`, { method: "DELETE" }),
};

// ---- environments ----------------------------------------------------------------------------
export const environmentsApi = {
  list: (projectId: string, name?: EnvName) => api<Environment[]>(`/projects/${projectId}/environments`, { query: { name } }),
  get: (projectId: string, envId: string) => api<Environment>(`/projects/${projectId}/environments/${envId}`),
  create: (projectId: string, body: { name: EnvName }) =>
    api<Environment>(`/projects/${projectId}/environments`, { method: "POST", body }),
  update: (projectId: string, envId: string, body: { name?: EnvName }) =>
    api<Environment>(`/projects/${projectId}/environments/${envId}`, { method: "PATCH", body }),
  remove: (projectId: string, envId: string) =>
    api<Environment>(`/projects/${projectId}/environments/${envId}`, { method: "DELETE" }),
};

// ---- servers (Admin, Devops only on the backend) ---------------------------------------------
export interface ServerInput {
  provider: string; region: string; cpuCores: number; ramGb: number; storageGb: number;
  publicIp: string; privateIp: string; status?: ServerStatus;
}
export const serversApi = {
  list: (envId: string) => api<Server[]>(`/environments/${envId}/servers`),
  get: (envId: string, id: string) => api<Server>(`/environments/${envId}/servers/${id}`),
  create: async (envId: string, body: ServerInput) =>
    (await api<{ server: Server }>(`/environments/${envId}/servers`, { method: "POST", body })).server,
  update: async (envId: string, id: string, body: Partial<ServerInput>) =>
    (await api<{ server: Server }>(`/environments/${envId}/servers/${id}`, { method: "PATCH", body })).server,
  remove: (envId: string, id: string) => api<{ message: string }>(`/environments/${envId}/servers/${id}`, { method: "DELETE" }),
};

// ---- applications ----------------------------------------------------------------------------
export interface ApplicationInput { name: string; version: string; status?: AppStatus }
export const applicationsApi = {
  list: async (serverId: string, q: { page?: number; limit?: number; search?: string; status?: AppStatus } = {}) =>
    fromFlat(await api<FlatEnvelope<Application>>(`/servers/${serverId}/applications`, { query: q })),
  create: async (serverId: string, body: ApplicationInput) =>
    (await api<{ application: Application }>(`/servers/${serverId}/applications`, { method: "POST", body })).application,
  update: async (serverId: string, id: string, body: Partial<ApplicationInput>) =>
    (await api<{ application: Application }>(`/servers/${serverId}/applications/${id}`, { method: "PATCH", body })).application,
  remove: (serverId: string, id: string) => api<{ message: string }>(`/servers/${serverId}/applications/${id}`, { method: "DELETE" }),
};

// ---- alerts & thresholds ---------------------------------------------------------------------
export interface AlertQuery {
  serverId?: string; type?: string; severity?: string; status?: string; page?: number; limit?: number;
}
export const alertsApi = {
  list: async (envId: string, q: AlertQuery = {}) => fromMeta(await api<MetaEnvelope<Alert>>(`/environments/${envId}/alerts`, { query: { ...q } })),
  get: (envId: string, id: string) => api<Alert>(`/environments/${envId}/alerts/${id}`),
  resolve: async (envId: string, id: string) =>
    (await api<{ alert: Alert }>(`/environments/${envId}/alerts/${id}/resolve`, { method: "PATCH" })).alert,
};
export type ThresholdsInput = Partial<Record<ThresholdKey, { warning: number; critical: number }>>;
export const thresholdsApi = {
  get: (envId: string, serverId: string) => api<ServerThresholds>(`/environments/${envId}/servers/${serverId}/alert-thresholds`),
  save: async (envId: string, serverId: string, body: ThresholdsInput) =>
    (await api<{ thresholds: ServerThresholds }>(`/environments/${envId}/servers/${serverId}/alert-thresholds`, { method: "PUT", body })).thresholds,
};

// ---- metrics ---------------------------------------------------------------------------------
export const metricsApi = {
  list: async (envId: string, serverId: string, q: { from?: string; to?: string; page?: number; limit?: number } = {}) =>
    fromMeta(await api<MetaEnvelope<Metric>>(`/environments/${envId}/servers/${serverId}/metrics`, { query: q })),
  latest: (envId: string, serverId: string) => api<Metric>(`/environments/${envId}/servers/${serverId}/metrics/latest`),
  record: async (envId: string, serverId: string, body: { cpuUsage: number; memoryUsage: number; diskUsage: number }) =>
    (await api<{ metric: Metric }>(`/environments/${envId}/servers/${serverId}/metrics`, { method: "POST", body })).metric,
};

// ---- dashboard -------------------------------------------------------------------------------
export const dashboardApi = {
  summary: (f: DashboardFilterValue) => api<DashboardSummary>("/dashboard/summary", { query: { ...f } }),
  metrics: (f: DashboardFilterValue, range: DashboardRange) => api<DashboardMetrics>("/dashboard/metrics", { query: { ...f, range } }),
  filters: () => api<DashboardFilters>("/dashboard/filters"),
};

// ---- team & users ----------------------------------------------------------------------------
export const teamApi = {
  list: (projectId: string) => api<TeamMember[]>(`/projects/${projectId}/members`),
  add: (projectId: string, userId: string) => api<TeamMember>(`/projects/${projectId}/members`, { method: "POST", body: { userId } }),
  remove: (projectId: string, assignmentId: string) => api<unknown>(`/projects/${projectId}/members/${assignmentId}`, { method: "DELETE" }),
};
export interface ProfileInput { fullName?: string; email?: string; password?: string }
export const usersApi = {
  list: async (q: { page?: number; limit?: number } = {}) => fromMeta(await api<MetaEnvelope<UserSummary>>("/users", { query: q })),
  updateProfile: async (body: ProfileInput) => (await api<{ user: UserSummary }>("/users/profile", { method: "PATCH", body })).user,
  create: async (body: { email: string; password: string; fullName: string; role?: Role }) =>
    (await api<{ user: UserSummary }>("/users", { method: "POST", body })).user,
};
