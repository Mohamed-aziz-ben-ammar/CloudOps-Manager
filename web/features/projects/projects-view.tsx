"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { FolderKanban, Layers, Pencil, Plus, Trash2, Users } from "lucide-react";
import { projectsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { Project } from "@/lib/api/types";
import { useDebouncedValue } from "@/hooks/use-debounce";
import { useAuth } from "@/components/layout/auth-context";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Pagination } from "@/components/ui/data-table";
import { EmptyState, ErrorState, PageHeader } from "@/components/ui/feedback";
import { RowActions } from "@/components/ui/row-actions";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { ProjectFormDialog } from "./project-form-dialog";

const LIMIT = 12;

export function ProjectsView() {
  const { role } = useAuth();
  const writable = can(role, "project.write");
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [creating, setCreating] = React.useState(false);
  const [editing, setEditing] = React.useState<Project | null>(null);
  const [deleting, setDeleting] = React.useState<Project | null>(null);
  const debounced = useDebouncedValue(search.trim());

  const params = { page, limit: LIMIT, search: debounced || undefined };
  const query = useQuery({ queryKey: qk.projects.list(params), queryFn: () => projectsApi.list(params), placeholderData: (prev) => prev });

  const remove = useMutation({
    mutationFn: (p: Project) => projectsApi.remove(p.idProject),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.projects.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      notifySuccess("Project deleted");
      setDeleting(null);
    },
    onError: notifyError,
  });

  return (
    <>
      <PageHeader title="Projects" description="Each project owns its environments, servers and team."
        actions={writable && <Button onClick={() => setCreating(true)}><Plus /> New project</Button>} />

      <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search projects by name…" label="Search projects" className="mb-5 max-w-sm" />

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : !query.data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading projects">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36" />)}</div>
      ) : query.data.items.length === 0 ? (
        <EmptyState icon={FolderKanban} title={debounced ? "No projects match your search" : "No projects yet"}
          description={debounced ? "Try a different name." : "Create your first project to start organising environments and servers."}
          action={writable && !debounced ? <Button onClick={() => setCreating(true)}><Plus /> New project</Button> : undefined} />
      ) : (
        <>
          <ul className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-3 ${query.isPlaceholderData ? "opacity-60 transition-opacity" : ""}`}>
            {query.data.items.map((project, i) => (
              <motion.li key={project.idProject} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04, duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
                <ProjectCard project={project} actions={writable ? [
                  { label: "Edit", icon: Pencil, onSelect: () => setEditing(project) },
                  { label: "Delete", icon: Trash2, destructive: true, onSelect: () => setDeleting(project) },
                ] : []} />
              </motion.li>
            ))}
          </ul>
          <Pagination page={query.data.page} totalPages={query.data.totalPages} total={query.data.total} limit={query.data.limit} onPageChange={setPage} />
        </>
      )}

      <ProjectFormDialog open={creating} onOpenChange={setCreating} />
      {editing && <ProjectFormDialog open onOpenChange={(o) => !o && setEditing(null)} project={editing} />}
      <ConfirmDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)} title="Delete project?" destructive confirmLabel="Delete project" loading={remove.isPending}
        description={<>This permanently deletes <strong className="text-foreground">{deleting?.name}</strong> together with its environments, servers, applications, metrics, alerts and team assignments.</>}
        onConfirm={() => deleting && remove.mutate(deleting)} />
    </>
  );
}

function ProjectCard({ project, actions }: { project: Project; actions: React.ComponentProps<typeof RowActions>["actions"] }) {
  const router = useRouter();
  return (
    <Card className="group relative h-full p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-pop">
      <div className="flex items-start justify-between gap-2">
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary/12 text-primary"><FolderKanban className="size-4" /></div>
        <div className="relative z-10 -mr-2 -mt-1"><RowActions label={`Actions for ${project.name}`} actions={actions} /></div>
      </div>
      <h2 className="mt-3 truncate text-base font-semibold tracking-tight">
        <Link href={`/projects/${project.idProject}`} className="after:absolute after:inset-0 after:rounded-xl" onMouseEnter={() => router.prefetch(`/projects/${project.idProject}`)}>{project.name}</Link>
      </h2>
      <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted-foreground">{project.description || "No description"}</p>
      <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><Layers className="size-3.5" aria-hidden />{project._count?.environments ?? 0} env</span>
        <span className="flex items-center gap-1.5"><Users className="size-3.5" aria-hidden />{project._count?.teamAssignments ?? 0} members</span>
        <span className="ml-auto">{formatDate(project.createdAt)}</span>
      </div>
    </Card>
  );
}
