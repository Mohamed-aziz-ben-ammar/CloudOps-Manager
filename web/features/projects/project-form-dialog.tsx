"use client";
import * as React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { projectsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { notifySuccess } from "@/lib/notify";
import type { Project } from "@/lib/api/types";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input, Textarea } from "@/components/ui/form";

// Mirrors CreateProjectDto: name required (max 100), description optional (max 500).
const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be at most 100 characters"),
  description: z.string().max(500, "Description must be at most 500 characters").optional(),
});
type Values = z.infer<typeof schema>;

export function ProjectFormDialog({ open, onOpenChange, project }: { open: boolean; onOpenChange: (o: boolean) => void; project?: Project }) {
  const queryClient = useQueryClient();
  const editing = !!project;
  const form = useForm<Values>({ resolver: zodResolver(schema), values: { name: project?.name ?? "", description: project?.description ?? "" } });

  const mutation = useMutation({
    mutationFn: (values: Values) => {
      const description = values.description?.trim() ?? "";
      return editing
        ? projectsApi.update(project.idProject, { name: values.name, description })
        : projectsApi.create({ name: values.name, ...(description ? { description } : {}) });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.projects.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      notifySuccess(editing ? "Project updated" : "Project created");
      form.reset();
      onOpenChange(false);
    },
  });

  const { errors } = form.formState;
  return (
    <FormDialog open={open} onOpenChange={(o) => { if (!o) mutation.reset(); onOpenChange(o); }} title={editing ? "Edit project" : "New project"}
      description={editing ? "Update the project’s name and description." : "Projects group environments, servers and team members."}
      submitLabel={editing ? "Save changes" : "Create project"} submitting={mutation.isPending} error={mutation.error?.message}
      onSubmit={form.handleSubmit((v) => mutation.mutate(v))}>
      <Field label="Name" htmlFor="project-name" error={errors.name?.message}>
        <Input id="project-name" autoFocus aria-invalid={!!errors.name} aria-describedby={errors.name ? "project-name-error" : undefined} {...form.register("name")} />
      </Field>
      <Field label="Description" htmlFor="project-description" error={errors.description?.message} hint="Optional · up to 500 characters">
        <Textarea id="project-description" aria-invalid={!!errors.description} {...form.register("description")} />
      </Field>
    </FormDialog>
  );
}
