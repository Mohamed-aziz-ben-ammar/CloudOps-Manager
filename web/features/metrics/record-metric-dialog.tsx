"use client";
import * as React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { metricsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { notifySuccess } from "@/lib/notify";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input } from "@/components/ui/form";

const pct = (label: string) => z.number({ invalid_type_error: `${label} must be a number` }).min(0, "Minimum is 0").max(100, "Maximum is 100");
// Mirrors CreateMetricDto: each usage is a number between 0 and 100.
const schema = z.object({ cpuUsage: pct("CPU"), memoryUsage: pct("Memory"), diskUsage: pct("Disk") });
type Values = z.infer<typeof schema>;

export function RecordMetricDialog({ onClose, envId, serverId }: { onClose: () => void; envId: string; serverId: string }) {
  const queryClient = useQueryClient();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { cpuUsage: 0, memoryUsage: 0, diskUsage: 0 } });
  const { errors } = form.formState;
  const mutation = useMutation({
    mutationFn: (v: Values) => metricsApi.record(envId, serverId, v),
    onSuccess: async () => {
      // Recording a sample can open or close alerts, so refresh those and the dashboard too.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: qk.metrics.server(envId, serverId) }),
        queryClient.invalidateQueries({ queryKey: qk.alerts.env(envId) }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
      notifySuccess("Sample recorded");
      onClose();
    },
  });
  const field = (name: keyof Values, label: string) => (
    <Field label={`${label} usage (%)`} htmlFor={`metric-${name}`} error={errors[name]?.message}>
      <Input id={`metric-${name}`} type="number" min={0} max={100} step="any" inputMode="decimal" aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `metric-${name}-error` : undefined} {...form.register(name, { valueAsNumber: true })} />
    </Field>
  );
  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title="Record a metric sample" description="Stores one utilisation sample for this server, timestamped now. Thresholds are evaluated immediately."
      submitLabel="Record sample" submitting={mutation.isPending} error={mutation.error?.message} onSubmit={form.handleSubmit((v) => mutation.mutate(v))}>
      <div className="grid gap-4 sm:grid-cols-3">{field("cpuUsage", "CPU")}{field("memoryUsage", "Memory")}{field("diskUsage", "Disk")}</div>
    </FormDialog>
  );
}
