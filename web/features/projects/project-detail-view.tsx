"use client";
import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { projectsApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { notifyError, notifySuccess } from "@/lib/notify";
import { useAuth } from "@/components/layout/auth-context";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorState, PageHeader } from "@/components/ui/feedback";
import { Skeleton } from "@/components/ui/skeleton";
import { TabPanel, Tabs } from "@/components/ui/tabs";
import { EnvironmentsPanel } from "@/features/environments/environments-panel";
import { MembersPanel } from "@/features/team/members-panel";
import { ProjectFormDialog } from "./project-form-dialog";

type Tab = "environments" | "team";

export function ProjectDetailView() {
  const { projectId } = useParams<{ projectId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const [tab, setTab] = React.useState<Tab>("environments");
  const [editing, setEditing] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const query = useQuery({ queryKey: qk.projects.detail(projectId), queryFn: () => projectsApi.get(projectId) });
  const remove = useMutation({
    mutationFn: () => projectsApi.remove(projectId),
    onSuccess: async () => {
      notifySuccess("Project deleted");
      router.replace("/projects");
      await queryClient.invalidateQueries({ queryKey: qk.projects.all });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: notifyError,
  });

  if (query.isError) return <><PageHeader title="Project" crumbs={[{ label: "Projects", href: "/projects" }, { label: "Not available" }]} /><ErrorState error={query.error} onRetry={() => void query.refetch()} /></>;
  if (!query.data) return <div className="space-y-4" role="status" aria-label="Loading project"><Skeleton className="h-4 w-40" /><Skeleton className="h-9 w-72" /><Skeleton className="h-64" /></div>;

  const project = query.data;
  const writable = can(role, "project.write");

  return (
    <>
      <PageHeader crumbs={[{ label: "Projects", href: "/projects" }, { label: project.name }]} title={project.name}
        description={project.description || `Created ${formatDate(project.createdAt)}`}
        actions={writable && (
          <>
            <Button variant="secondary" onClick={() => setEditing(true)}><Pencil /> Edit</Button>
            <Button variant="outlineDanger" onClick={() => setDeleting(true)}><Trash2 /> Delete</Button>
          </>
        )} />
      <Tabs id="project" label="Project sections" value={tab} onChange={setTab} tabs={[
        { value: "environments", label: "Environments", count: project.environments.length },
        { value: "team", label: "Team", count: project._count?.teamAssignments },
      ]} />
      <TabPanel id="project" value="environments" active={tab === "environments"}><EnvironmentsPanel projectId={projectId} writable={can(role, "environment.write")} /></TabPanel>
      <TabPanel id="project" value="team" active={tab === "team"}><MembersPanel projectId={projectId} manage={can(role, "team.manage")} /></TabPanel>

      {editing && <ProjectFormDialog open onOpenChange={(o) => !o && setEditing(false)} project={project} />}
      <ConfirmDialog open={deleting} onOpenChange={setDeleting} title="Delete project?" destructive confirmLabel="Delete project" loading={remove.isPending}
        description={<>This permanently deletes <strong className="text-foreground">{project.name}</strong> and everything inside it.</>} onConfirm={() => remove.mutate()} />
    </>
  );
}
