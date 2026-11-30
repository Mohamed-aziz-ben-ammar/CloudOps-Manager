"use client";
import * as React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { serversApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { notifySuccess } from "@/lib/notify";
import { SERVER_STATUSES, type Server } from "@/lib/api/types";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input, Select } from "@/components/ui/form";

const count = (label: string) => z.number({ invalid_type_error: `${label} must be a whole number` }).int(`${label} must be a whole number`).min(1, `${label} must be at least 1`);
// Mirrors CreateServerDto: non-empty strings, integers >= 1, optional status enum.
const schema = z.object({
  provider: z.string().trim().min(1, "Provider is required"),
  region: z.string().trim().min(1, "Region is required"),
  cpuCores: count("CPU cores"),
  ramGb: count("RAM"),
  storageGb: count("Storage"),
  publicIp: z.string().trim().min(1, "Public IP is required"),
  privateIp: z.string().trim().min(1, "Private IP is required"),
  status: z.enum(SERVER_STATUSES),
});
type Values = z.infer<typeof schema>;

export function ServerFormDialog({ open, onOpenChange, envId, server }: { open: boolean; onOpenChange: (o: boolean) => void; envId: string; server?: Server }) {
  const queryClient = useQueryClient();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    values: { provider: server?.provider ?? "", region: server?.region ?? "", cpuCores: server?.cpuCores ?? 2, ramGb: server?.ramGb ?? 4, storageGb: server?.storageGb ?? 50,
      publicIp: server?.publicIp ?? "", privateIp: server?.privateIp ?? "", status: server?.status ?? "Running" },
  });
  const { errors } = form.formState;

  const mutation = useMutation({
    mutationFn: (v: Values) => (server ? serversApi.update(envId, server.idServer, v) : serversApi.create(envId, v)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.servers.list(envId) });
      await queryClient.invalidateQueries({ queryKey: ["environments"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      notifySuccess(server ? "Server updated" : "Server created");
      onOpenChange(false);
    },
  });

  const text = (name: keyof Values, label: string, placeholder?: string) => (
    <Field label={label} htmlFor={`server-${name}`} error={errors[name]?.message}>
      <Input id={`server-${name}`} placeholder={placeholder} aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `server-${name}-error` : undefined} {...form.register(name)} />
    </Field>
  );
  const num = (name: "cpuCores" | "ramGb" | "storageGb", label: string) => (
    <Field label={label} htmlFor={`server-${name}`} error={errors[name]?.message}>
      <Input id={`server-${name}`} type="number" min={1} step={1} inputMode="numeric" aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `server-${name}-error` : undefined} {...form.register(name, { valueAsNumber: true })} />
    </Field>
  );

  return (
    <FormDialog open={open} onOpenChange={(o) => { if (!o) mutation.reset(); onOpenChange(o); }} title={server ? "Edit server" : "Add server"}
      description="Describe the machine as it is provisioned with your cloud provider." submitLabel={server ? "Save changes" : "Add server"}
      submitting={mutation.isPending} error={mutation.error?.message} onSubmit={form.handleSubmit((v) => mutation.mutate(v))}>
      <div className="grid gap-4 sm:grid-cols-2">{text("provider", "Provider", "AWS")}{text("region", "Region", "eu-west-1")}</div>
      <div className="grid gap-4 sm:grid-cols-3">{num("cpuCores", "CPU cores")}{num("ramGb", "RAM (GB)")}{num("storageGb", "Storage (GB)")}</div>
      <div className="grid gap-4 sm:grid-cols-2">{text("publicIp", "Public IP", "203.0.113.10")}{text("privateIp", "Private IP", "10.0.0.10")}</div>
      <Field label="Status" htmlFor="server-status">
        <Select id="server-status" {...form.register("status")}>{SERVER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
      </Field>
    </FormDialog>
  );
}
