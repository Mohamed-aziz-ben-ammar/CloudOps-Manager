"use client";
import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowUpRight, Layers, Pencil, Plus, Server, Trash2 } from "lucide-react";
import { environmentsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { Environment } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { RowActions } from "@/components/ui/row-actions";
import { Skeleton } from "@/components/ui/skeleton";
import { EnvBadge } from "@/components/ui/status";
import { EnvironmentFormDialog } from "./environment-form-dialog";

/** Environments of one project as cards linking to the environment's servers and alerts. */
export function EnvironmentsPanel({ projectId, writable }: { projectId: string; writable: boolean }) {
  const queryClient = useQueryClient();
  const [adding, setAdding] = React.useState(false);
  const [editing, setEditing] = React.useState<Environment | null>(null);
  const [deleting, setDeleting] = React.useState<Environment | null>(null);
  const query = useQuery({ queryKey: qk.environments.list(projectId), queryFn: () => environmentsApi.list(projectId) });

  const remove = useMutation({
    mutationFn: (env: Environment) => environmentsApi.remove(projectId, env.idEnv),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.environments.list(projectId) });
      await queryClient.invalidateQueries({ queryKey: qk.projects.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      notifySuccess("Environment deleted");
      setDeleting(null);
    },
    onError: notifyError,
  });

  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data) return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><Skeleton className="h-32" /><Skeleton className="h-32" /></div>;
  const envs = query.data;

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{envs.length} of 3 environments</p>
        {writable && <Button size="sm" onClick={() => setAdding(true)} disabled={envs.length >= 3}><Plus /> Add environment</Button>}
      </div>
      {envs.length === 0 ? (
        <EmptyState icon={Layers} title="No environments yet" description="Add Development, Staging or Production to start registering servers."
          action={writable ? <Button onClick={() => setAdding(true)}><Plus /> Add environment</Button> : undefined} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {envs.map((env, i) => (
            <motion.li key={env.idEnv} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.3 }}>
              <Card className="relative p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-pop">
                <div className="flex items-start justify-between">
                  <EnvBadge name={env.name} />
                  <div className="relative z-10 -mr-2 -mt-1">
                    <RowActions label={`Actions for ${env.name}`} actions={writable ? [
                      { label: "Rename", icon: Pencil, onSelect: () => setEditing(env) },
                      { label: "Delete", icon: Trash2, destructive: true, onSelect: () => setDeleting(env) },
                    ] : []} />
                  </div>
                </div>
                <h3 className="mt-3 text-base font-semibold tracking-tight">
                  <Link href={`/projects/${projectId}/environments/${env.idEnv}`} className="after:absolute after:inset-0 after:rounded-xl">{env.name}</Link>
                </h3>
                <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5"><Server className="size-3.5" aria-hidden />{env._count?.servers ?? 0} server{env._count?.servers === 1 ? "" : "s"}</span>
                  <ArrowUpRight className="size-4" aria-hidden />
                </div>
              </Card>
            </motion.li>
          ))}
        </ul>
      )}
      {adding && <EnvironmentFormDialog open onOpenChange={(o) => !o && setAdding(false)} projectId={projectId} existing={envs} />}
      {editing && <EnvironmentFormDialog open onOpenChange={(o) => !o && setEditing(null)} projectId={projectId} existing={envs} environment={editing} />}
      <ConfirmDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)} title="Delete environment?" destructive confirmLabel="Delete environment" loading={remove.isPending}
        description={<>This permanently deletes the <strong className="text-foreground">{deleting?.name}</strong> environment with all its servers, applications, metrics and alerts.</>}
        onConfirm={() => deleting && remove.mutate(deleting)} />
    </>
  );
}
