"use client";
import { motion } from "motion/react";
import { BellRing, Boxes, FolderKanban, Layers, Server } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { cn } from "@/lib/utils";
import type { DashboardSummary } from "@/lib/api/types";
import type { Tone } from "@/components/ui/status";

const iconTone: Record<Tone, string> = {
  primary: "bg-primary/12 text-primary", success: "bg-success/12 text-success", danger: "bg-danger/12 text-danger",
  warning: "bg-warning/14 text-warning", info: "bg-info/12 text-info", neutral: "bg-muted text-muted-foreground",
};
const barTone: Record<string, string> = { success: "bg-success", danger: "bg-danger", warning: "bg-warning", info: "bg-info", neutral: "bg-muted-foreground/50" };

function Kpi({ label, value, hint, icon: Icon, tone, index }: { label: string; value: number; hint: string; icon: React.ComponentType<{ className?: string }>; tone: Tone; index: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
      <Card className="h-full p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">{label}</p>
          <span className={cn("flex size-8 items-center justify-center rounded-lg", iconTone[tone])}><Icon className="size-4" /></span>
        </div>
        <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight"><AnimatedNumber value={value} /></p>
        <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p>
      </Card>
    </motion.div>
  );
}

interface Segment { label: string; value: number; tone: keyof typeof barTone }
function Distribution({ title, segments, index }: { title: string; segments: Segment[]; index: number }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + index * 0.05, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
      <Card className="h-full p-5">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-semibold">{title}</h3>
          <span className="text-xs tabular-nums text-muted-foreground">{total} total</span>
        </div>
        <div className="mt-4 flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-muted" role="img"
          aria-label={total === 0 ? `${title}: none` : `${title}: ${segments.map((s) => `${s.value} ${s.label}`).join(", ")}`}>
          {segments.filter((s) => s.value > 0).map((s) => (
            <motion.div key={s.label} className={cn("h-full", barTone[s.tone])} initial={{ width: 0 }} animate={{ width: `${(s.value / total) * 100}%` }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} />
          ))}
        </div>
        <ul className="mt-4 grid grid-cols-3 gap-2">
          {segments.map((s) => (
            <li key={s.label} className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><span className={cn("size-2 shrink-0 rounded-full", barTone[s.tone])} aria-hidden /><span className="truncate">{s.label}</span></div>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">{s.value}</p>
            </li>
          ))}
        </ul>
      </Card>
    </motion.div>
  );
}

export function KpiGrid({ summary }: { summary: DashboardSummary | undefined }) {
  if (!summary) {
    return (
      <div className="space-y-4" role="status" aria-label="Loading overview">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-[124px]" />)}</div>
        <div className="grid gap-4 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-[148px]" />)}</div>
      </div>
    );
  }
  const { projects, environments, servers, applications, alerts } = summary.counters;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi index={0} label="Projects" value={projects} hint="In current scope" icon={FolderKanban} tone="primary" />
        <Kpi index={1} label="Environments" value={environments} hint="Development, staging, production" icon={Layers} tone="info" />
        <Kpi index={2} label="Servers" value={servers.total} hint={`${servers.running} running`} icon={Server} tone="success" />
        <Kpi index={3} label="Applications" value={applications.total} hint={`${applications.deployed} deployed`} icon={Boxes} tone="primary" />
        <Kpi index={4} label="Active alerts" value={alerts.active} hint={alerts.critical > 0 ? `${alerts.critical} critical` : "No critical alerts"} icon={BellRing} tone={alerts.critical > 0 ? "danger" : alerts.active > 0 ? "warning" : "success"} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Distribution index={0} title="Servers by status" segments={[
          { label: "Running", value: servers.running, tone: "success" }, { label: "Stopped", value: servers.stopped, tone: "neutral" }, { label: "Maintenance", value: servers.maintenance, tone: "warning" }]} />
        <Distribution index={1} title="Applications by status" segments={[
          { label: "Deployed", value: applications.deployed, tone: "success" }, { label: "Building", value: applications.building, tone: "info" }, { label: "Failed", value: applications.failed, tone: "danger" }]} />
        <Distribution index={2} title="Active alerts by severity" segments={[
          { label: "Critical", value: alerts.critical, tone: "danger" }, { label: "Warning", value: alerts.warning, tone: "warning" }, { label: "Info", value: alerts.info, tone: "info" }]} />
      </div>
    </div>
  );
}
