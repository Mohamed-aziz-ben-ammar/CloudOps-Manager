"use client";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cpu, HardDrive, Info, MemoryStick } from "lucide-react";
import { thresholdsApi, type ThresholdsInput } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { can } from "@/lib/permissions";
import { notifySuccess } from "@/lib/notify";
import type { ServerThresholds, ThresholdKey } from "@/lib/api/types";
import { useAuth } from "@/components/layout/auth-context";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/feedback";
import { Input, Label } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/status";

const METRICS: { key: ThresholdKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "cpu", label: "CPU", icon: Cpu }, { key: "memory", label: "Memory", icon: MemoryStick }, { key: "disk", label: "Disk", icon: HardDrive },
];
type Draft = Record<ThresholdKey, { warning: string; critical: string }>;

const toDraft = (t: ServerThresholds): Draft => Object.fromEntries(METRICS.map(({ key }) => [key, { warning: t[key].warning?.toString() ?? "", critical: t[key].critical?.toString() ?? "" }])) as Draft;

/** Mirrors the backend rules: 0 <= warning < critical <= 100 (the backend requires both values for a metric). */
function validate(w: string, c: string): { error?: string; values?: { warning: number; critical: number } } {
  if (w === "" && c === "") return {};
  if (w === "" || c === "") return { error: "Set both a warning and a critical value." };
  const warning = Number(w), critical = Number(c);
  if (!Number.isFinite(warning) || !Number.isFinite(critical)) return { error: "Enter valid numbers." };
  if (warning < 0 || critical > 100) return { error: "Values must be between 0 and 100." };
  if (warning >= critical) return { error: "Warning must be lower than critical." };
  return { values: { warning, critical } };
}

export function ThresholdsPanel({ envId, serverId }: { envId: string; serverId: string }) {
  const query = useQuery({ queryKey: qk.thresholds(envId, serverId), queryFn: () => thresholdsApi.get(envId, serverId) });
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data) return <div className="grid gap-4 lg:grid-cols-3"><Skeleton className="h-64" /><Skeleton className="h-64" /><Skeleton className="h-64" /></div>;
  // Re-mount the form whenever fresh data arrives so the draft always starts from the saved values.
  return <ThresholdsForm key={query.dataUpdatedAt} envId={envId} serverId={serverId} data={query.data} />;
}

function ThresholdsForm({ envId, serverId, data }: { envId: string; serverId: string; data: ServerThresholds }) {
  const { role } = useAuth();
  const writable = can(role, "threshold.write");
  const queryClient = useQueryClient();
  const [draft, setDraft] = React.useState<Draft>(() => toDraft(data));
  const results = Object.fromEntries(METRICS.map(({ key }) => [key, validate(draft[key].warning, draft[key].critical)])) as Record<ThresholdKey, ReturnType<typeof validate>>;
  const hasError = METRICS.some(({ key }) => results[key].error);
  const payload: ThresholdsInput = {};
  for (const { key } of METRICS) { const v = results[key].values; if (v) payload[key] = v; }
  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(data));

  const save = useMutation({
    mutationFn: () => thresholdsApi.save(envId, serverId, payload),
    onSuccess: async (saved) => {
      queryClient.setQueryData(qk.thresholds(envId, serverId), saved);
      notifySuccess("Thresholds saved");
    },
  });

  const set = (key: ThresholdKey, field: "warning" | "critical", value: string) => setDraft((d) => ({ ...d, [key]: { ...d[key], [field]: value } }));

  return (
    <div>
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden />
        <p>When utilisation reaches the <strong className="text-warning">warning</strong> level the server needs attention soon; at the <strong className="text-danger">critical</strong> level action is needed now. Critical must always be higher than warning. Metrics without custom values use the platform defaults when available.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {METRICS.map(({ key, label, icon: Icon }) => {
          const { error, values } = results[key];
          const source = data[key].source;
          return (
            <Card key={key} className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold"><Icon className="size-4 text-muted-foreground" aria-hidden />{label}</h3>
                <Badge tone={source === "custom" ? "primary" : "neutral"}>{source === "custom" ? "Custom" : "Default"}</Badge>
              </div>
              <div className="mt-5" role="img" aria-label={values ? `Healthy below ${values.warning}%, warning from ${values.warning}% to ${values.critical}%, critical above ${values.critical}%` : "No thresholds configured"}>
                <div className="relative h-2.5 overflow-hidden rounded-full bg-muted">
                  {values && (<>
                    <div className="absolute inset-y-0 left-0 bg-success/70 transition-all duration-300" style={{ width: `${values.warning}%` }} />
                    <div className="absolute inset-y-0 bg-warning/80 transition-all duration-300" style={{ left: `${values.warning}%`, width: `${values.critical - values.warning}%` }} />
                    <div className="absolute inset-y-0 right-0 bg-danger/80 transition-all duration-300" style={{ left: `${values.critical}%` }} />
                  </>)}
                </div>
                <div className="mt-1 flex justify-between text-[11px] text-muted-foreground"><span>0%</span><span>100%</span></div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {(["warning", "critical"] as const).map((field) => (
                  <div key={field} className="space-y-1.5">
                    <Label htmlFor={`${key}-${field}`} className={field === "warning" ? "text-warning" : "text-danger"}>{field === "warning" ? "Warning %" : "Critical %"}</Label>
                    <Input id={`${key}-${field}`} type="number" min={0} max={100} step="any" inputMode="decimal" disabled={!writable} value={draft[key][field]} onChange={(e) => set(key, field, e.target.value)} aria-invalid={!!error} aria-describedby={error ? `${key}-error` : undefined} />
                  </div>
                ))}
              </div>
              {error && <p id={`${key}-error`} role="alert" className="mt-3 text-xs text-danger">{error}</p>}
            </Card>
          );
        })}
      </div>
      {save.error && <p role="alert" className="mt-4 text-sm text-danger">{save.error.message}</p>}
      {writable ? (
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" disabled={!dirty || save.isPending} onClick={() => setDraft(toDraft(data))}>Reset</Button>
          <Button loading={save.isPending} disabled={!dirty || hasError || Object.keys(payload).length === 0} onClick={() => save.mutate()}>Save thresholds</Button>
        </div>
      ) : <p className="mt-4 text-xs text-muted-foreground">Only Admin and Devops roles can change thresholds.</p>}
    </div>
  );
}
