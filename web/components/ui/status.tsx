import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from "lucide-react";
import type { AlertSeverity, AlertStatus, AppStatus, EnvName, Role, ServerStatus } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "primary";

const toneClass: Record<Tone, string> = {
  success: "bg-success/12 text-success ring-success/25",
  warning: "bg-warning/14 text-warning ring-warning/30",
  danger: "bg-danger/12 text-danger ring-danger/25",
  info: "bg-info/12 text-info ring-info/25",
  primary: "bg-primary/12 text-primary ring-primary/25",
  neutral: "bg-muted text-muted-foreground ring-border",
};
const dotClass: Record<Tone, string> = {
  success: "bg-success", warning: "bg-warning", danger: "bg-danger", info: "bg-info", primary: "bg-primary", neutral: "bg-muted-foreground/60",
};

interface BadgeProps { tone: Tone; children: React.ReactNode; dot?: boolean; pulse?: boolean; icon?: React.ReactNode; className?: string }

/** Status is always conveyed by text (and an icon or dot), never by colour alone. */
export function Badge({ tone, children, dot, pulse, icon, className }: BadgeProps) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", toneClass[tone], className)}>
      {dot && (
        <span className="relative flex size-1.5" aria-hidden>
          {pulse && <span className={cn("absolute inset-0 rounded-full", dotClass[tone])} style={{ animation: "pulse-ring 1.8s ease-out infinite" }} />}
          <span className={cn("relative size-1.5 rounded-full", dotClass[tone])} />
        </span>
      )}
      {icon}
      {children}
    </span>
  );
}

export const serverTone: Record<ServerStatus, Tone> = { Running: "success", Stopped: "neutral", Maintenance: "warning" };
export const appTone: Record<AppStatus, Tone> = { Deployed: "success", Failed: "danger", Building: "info" };
export const severityTone: Record<AlertSeverity, Tone> = { Critical: "danger", Warning: "warning", Info: "info" };

export const ServerStatusBadge = ({ status }: { status: ServerStatus }) => (
  <Badge tone={serverTone[status]} dot pulse={status === "Running"}>{status}</Badge>
);
export const AppStatusBadge = ({ status }: { status: AppStatus }) => (
  <Badge tone={appTone[status]} dot pulse={status === "Building"}>{status}</Badge>
);
export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const Icon = severity === "Critical" ? OctagonAlert : severity === "Warning" ? AlertTriangle : Info;
  return <Badge tone={severityTone[severity]} icon={<Icon className="size-3" aria-hidden />}>{severity}</Badge>;
}
export const AlertStatusBadge = ({ status }: { status: AlertStatus }) =>
  status === "Active" ? (
    <Badge tone="danger" dot pulse>Active</Badge>
  ) : (
    <Badge tone="success" icon={<CheckCircle2 className="size-3" aria-hidden />}>Resolved</Badge>
  );
const envTone: Record<EnvName, Tone> = { Production: "primary", Staging: "warning", Development: "neutral" };
export const EnvBadge = ({ name }: { name: EnvName }) => <Badge tone={envTone[name]}>{name}</Badge>;
const roleTone: Record<Role, Tone> = { Admin: "primary", Devops: "info", Viewer: "neutral" };
export const RoleBadge = ({ role }: { role: Role }) => <Badge tone={roleTone[role]}>{role}</Badge>;
