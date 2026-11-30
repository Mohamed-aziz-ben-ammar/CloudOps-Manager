"use client";
import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { environmentsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { notifySuccess } from "@/lib/notify";
import { ENV_NAMES, type EnvName, type Environment } from "@/lib/api/types";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Select } from "@/components/ui/form";

/**
 * Create or rename an environment. The backend expects one environment per name in a project but no
 * unique index exists in the migrations, so names already in use are excluded here to prevent duplicates.
 */
export function EnvironmentFormDialog({ open, onOpenChange, projectId, existing, environment }: {
  open: boolean; onOpenChange: (o: boolean) => void; projectId: string; existing: Environment[]; environment?: Environment;
}) {
  const queryClient = useQueryClient();
  const used = new Set(existing.filter((e) => e.idEnv !== environment?.idEnv).map((e) => e.name));
  const available = ENV_NAMES.filter((n) => !used.has(n));
  const [name, setName] = React.useState<EnvName | "">(environment?.name ?? available[0] ?? "");

  const mutation = useMutation({
    mutationFn: (value: EnvName) => environment ? environmentsApi.update(projectId, environment.idEnv, { name: value }) : environmentsApi.create(projectId, { name: value }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.environments.list(projectId) });
      await queryClient.invalidateQueries({ queryKey: qk.projects.detail(projectId) });
      await queryClient.invalidateQueries({ queryKey: qk.projects.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      notifySuccess(environment ? "Environment updated" : "Environment created");
      onOpenChange(false);
    },
  });

  return (
    <FormDialog open={open} onOpenChange={(o) => { if (!o) mutation.reset(); onOpenChange(o); }} title={environment ? "Rename environment" : "Add environment"}
      description="Each project can have a Development, Staging and Production environment." submitLabel={environment ? "Save" : "Add environment"}
      submitting={mutation.isPending} error={available.length === 0 ? "All environment names are already in use for this project." : mutation.error?.message}
      onSubmit={(e) => { e.preventDefault(); if (name) mutation.mutate(name); }}>
      <Field label="Environment" htmlFor="env-name">
        <Select id="env-name" value={name} onChange={(e) => setName(e.target.value as EnvName)} disabled={available.length === 0}>
          {available.map((n) => <option key={n} value={n}>{n}</option>)}
        </Select>
      </Field>
    </FormDialog>
  );
}
