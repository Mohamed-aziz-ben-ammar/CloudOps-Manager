import type { Role } from "./api/types";

/**
 * UI capabilities per role. The backend is the authority:
 *  - "backend" entries mirror @Roles() decorators in the NestJS controllers.
 *  - "policy" entries are NOT enforced by the backend today (projects, environments and team
 *    assignments have no guards). They are a conservative frontend policy and should be mirrored
 *    server-side.
 */
const matrix = {
  "server.read": ["Admin", "Devops"], // backend: ServersController class-level @Roles
  "server.write": ["Admin", "Devops"], // backend
  "application.write": ["Admin", "Devops"], // backend
  "alert.resolve": ["Admin", "Devops"], // backend
  "threshold.write": ["Admin", "Devops"], // backend
  "metric.record": ["Admin", "Devops"], // backend
  "users.read": ["Admin"], // backend: GET /users is Admin only
  "project.write": ["Admin", "Devops"], // policy
  "environment.write": ["Admin", "Devops"], // policy
  "team.manage": ["Admin"], // policy (also needs GET /users, which is Admin only)
} as const satisfies Record<string, readonly Role[]>;

export type Capability = keyof typeof matrix;

export function can(role: Role | undefined, capability: Capability): boolean {
  if (!role) return false;
  return (matrix[capability] as readonly Role[]).includes(role);
}
