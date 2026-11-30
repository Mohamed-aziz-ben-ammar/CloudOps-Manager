"use client";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Info, Plus, UserMinus, Users } from "lucide-react";
import { teamApi, usersApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { notifyError, notifySuccess } from "@/lib/notify";
import { formatDate } from "@/lib/utils";
import type { TeamMember } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable } from "@/components/ui/data-table";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Select } from "@/components/ui/form";
import { RoleBadge } from "@/components/ui/status";

function Avatar({ name }: { name: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
  return <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold text-primary" aria-hidden>{initials}</span>;
}

/** Team assignments of a project. The role shown is the user's global role: assignments have none of their own. */
export function MembersPanel({ projectId, manage }: { projectId: string; manage: boolean }) {
  const queryClient = useQueryClient();
  const [adding, setAdding] = React.useState(false);
  const [removing, setRemoving] = React.useState<TeamMember | null>(null);
  const query = useQuery({ queryKey: qk.projects.members(projectId), queryFn: () => teamApi.list(projectId) });

  const remove = useMutation({
    mutationFn: (m: TeamMember) => teamApi.remove(projectId, m.idTeamAssign),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.projects.members(projectId) });
      await queryClient.invalidateQueries({ queryKey: qk.projects.all });
      notifySuccess("Member removed");
      setRemoving(null);
    },
    onError: notifyError,
  });

  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">{query.data ? `${query.data.length} member${query.data.length === 1 ? "" : "s"}` : "Loading…"}</p>
        {manage && <Button size="sm" onClick={() => setAdding(true)}><Plus /> Add member</Button>}
      </div>
      {!manage && (
        <p className="mb-4 flex items-start gap-2 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />Only administrators can change team assignments.</p>
      )}
      <DataTable<TeamMember> caption="Project members" rows={query.data ?? []} loading={!query.data} rowKey={(m) => m.idTeamAssign}
        empty={<EmptyState icon={Users} title="No members assigned" description="Assign users to give them a place on this project." action={manage ? <Button onClick={() => setAdding(true)}><Plus /> Add member</Button> : undefined} />}
        columns={[
          { key: "name", header: "Member", sort: (m) => m.user.fullName, cell: (m) => (
            <div className="flex items-center gap-3"><Avatar name={m.user.fullName} /><div className="min-w-0"><p className="truncate font-medium">{m.user.fullName}</p><p className="truncate text-xs text-muted-foreground">{m.user.email}</p></div></div>) },
          { key: "role", header: "Role", sort: (m) => m.user.role, cell: (m) => <RoleBadge role={m.user.role} /> },
          { key: "joined", header: "Joined", sort: (m) => m.joinedAt, cell: (m) => <span className="text-muted-foreground">{formatDate(m.joinedAt)}</span> },
          ...(manage ? [{ key: "actions", header: "", className: "w-12 text-right", cell: (m: TeamMember) => (
            <Button variant="ghost" size="icon" aria-label={`Remove ${m.user.fullName}`} onClick={() => setRemoving(m)}><UserMinus /></Button>) }] : []),
        ]} />
      {adding && <AddMemberDialog projectId={projectId} existing={query.data ?? []} onClose={() => setAdding(false)} />}
      <ConfirmDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)} title="Remove member?" destructive confirmLabel="Remove" loading={remove.isPending}
        description={<><strong className="text-foreground">{removing?.user.fullName}</strong> will lose their assignment to this project. Their account is not deleted.</>}
        onConfirm={() => removing && remove.mutate(removing)} />
    </>
  );
}

function AddMemberDialog({ projectId, existing, onClose }: { projectId: string; existing: TeamMember[]; onClose: () => void }) {
  const queryClient = useQueryClient();
  // GET /users is Admin only and accepts no search parameter, so we load one page of up to 100 users.
  const users = useQuery({ queryKey: qk.users({ limit: 100 }), queryFn: () => usersApi.list({ limit: 100 }) });
  const assigned = new Set(existing.map((m) => m.userId));
  const candidates = (users.data?.items ?? []).filter((u) => !assigned.has(u.idUser));
  const [userId, setUserId] = React.useState("");
  const selected = userId || candidates[0]?.idUser || "";

  const add = useMutation({
    mutationFn: () => teamApi.add(projectId, selected),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: qk.projects.members(projectId) });
      await queryClient.invalidateQueries({ queryKey: qk.projects.all });
      notifySuccess("Member added");
      onClose();
    },
  });

  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title="Add member" description="Assign an existing user to this project." submitLabel="Add member"
      submitting={add.isPending} error={users.isError ? users.error.message : add.error?.message}
      onSubmit={(e) => { e.preventDefault(); if (selected) add.mutate(); }}>
      <Field label="User" htmlFor="member-user" hint={users.data && users.data.total > users.data.items.length ? `Showing the first ${users.data.items.length} of ${users.data.total} users.` : undefined}>
        <Select id="member-user" value={selected} onChange={(e) => setUserId(e.target.value)} disabled={users.isLoading || candidates.length === 0}>
          {users.isLoading && <option>Loading users…</option>}
          {!users.isLoading && candidates.length === 0 && <option>No users available to add</option>}
          {candidates.map((u) => <option key={u.idUser} value={u.idUser}>{u.fullName} · {u.email} ({u.role})</option>)}
        </Select>
      </Field>
    </FormDialog>
  );
}
