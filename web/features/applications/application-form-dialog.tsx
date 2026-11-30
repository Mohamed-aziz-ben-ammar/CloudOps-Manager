"use client";
import * as React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { applicationsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { notifySuccess } from "@/lib/notify";
import { APP_STATUSES, type Application } from "@/lib/api/types";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input, Select } from "@/components/ui/form";

const schema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  version: z.string().trim().min(1, "Version is required"),
  status: z.enum(APP_STATUSES),
});
type Values = z.infer<typeof schema>;

export function ApplicationFormDialog({ onClose, serverId, application }: { onClose: () => void; serverId: string; application?: Application }) {
  const queryClient = useQueryClient();
  const form = useForm<Values>({ resolver: zodResolver(schema), values: { name: application?.name ?? "", version: application?.version ?? "", status: application?.status ?? "Building" } });
  const { errors } = form.formState;
  const mutation = useMutation({
    mutationFn: (v: Values) => (application ? applicationsApi.update(serverId, application.idApp, v) : applicationsApi.create(serverId, v)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.applications.server(serverId) });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      notifySuccess(application ? "Application updated" : "Application created");
      onClose();
    },
  });
  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={application ? "Edit application" : "Add application"} description="An application deployed on this server."
      submitLabel={application ? "Save changes" : "Add application"} submitting={mutation.isPending} error={mutation.error?.message} onSubmit={form.handleSubmit((v) => mutation.mutate(v))}>
      <Field label="Name" htmlFor="app-name" error={errors.name?.message}><Input id="app-name" autoFocus placeholder="billing-api" aria-invalid={!!errors.name} aria-describedby={errors.name ? "app-name-error" : undefined} {...form.register("name")} /></Field>
      <Field label="Version" htmlFor="app-version" error={errors.version?.message}><Input id="app-version" placeholder="1.4.2" aria-invalid={!!errors.version} aria-describedby={errors.version ? "app-version-error" : undefined} {...form.register("version")} /></Field>
      <Field label="Status" htmlFor="app-status"><Select id="app-status" {...form.register("status")}>{APP_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select></Field>
    </FormDialog>
  );
}
