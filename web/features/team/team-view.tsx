"use client";
import * as React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Users } from "lucide-react";
import { usersApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
import { qk } from "@/lib/query-keys";
import { can } from "@/lib/permissions";
import { notifySuccess } from "@/lib/notify";
import { ROLES, type UserSummary } from "@/lib/api/types";
import { useAuth } from "@/components/layout/auth-context";
import { Button } from "@/components/ui/button";
import { DataTable, Pagination } from "@/components/ui/data-table";
import { EmptyState, ErrorState, PageHeader } from "@/components/ui/feedback";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { RoleBadge } from "@/components/ui/status";

const LIMIT = 20;
// Mirrors CreateUserDto.
const schema = z.object({
  fullName: z.string().trim().min(1, "Full name is required"),
  email: z.string().min(1, "Email is required").email("Please provide a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters long"),
  role: z.enum(ROLES),
});
type Values = z.infer<typeof schema>;

export function TeamView() {
  const { role } = useAuth();
  const [page, setPage] = React.useState(1);
  const [creating, setCreating] = React.useState(false);
  const allowed = can(role, "users.read");
  const query = useQuery({ queryKey: qk.users({ page, limit: LIMIT }), queryFn: () => usersApi.list({ page, limit: LIMIT }), enabled: allowed, placeholderData: (prev) => prev });

  if (!allowed) return <><PageHeader title="Team" /><ErrorState error={new ApiError("Forbidden", 403)} /></>;

  return (
    <>
      <PageHeader title="Team" description="Everyone with an account. Assign people to projects from the project’s Team tab."
        actions={<Button onClick={() => setCreating(true)}><Plus /> Add user</Button>} />
      {query.isError ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : (
        <>
          <DataTable<UserSummary> caption="Users" rows={query.data?.items ?? []} loading={!query.data} rowKey={(u) => u.idUser}
            empty={<EmptyState icon={Users} title="No users" />}
            columns={[
              { key: "name", header: "Name", sort: (u) => u.fullName, cell: (u) => <span className="font-medium">{u.fullName}</span> },
              { key: "email", header: "Email", sort: (u) => u.email, cell: (u) => <span className="text-muted-foreground">{u.email}</span> },
              { key: "role", header: "Role", sort: (u) => u.role, cell: (u) => <RoleBadge role={u.role} /> },
            ]} />
          {query.data && <Pagination page={query.data.page} totalPages={query.data.totalPages} total={query.data.total} limit={query.data.limit} onPageChange={setPage} />}
        </>
      )}
      {creating && <CreateUserDialog onClose={() => setCreating(false)} />}
    </>
  );
}

function CreateUserDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { fullName: "", email: "", password: "", role: "Viewer" } });
  const { errors } = form.formState;
  const mutation = useMutation({
    mutationFn: (v: Values) => usersApi.create(v),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["users"] }); notifySuccess("User created"); onClose(); },
  });
  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title="Add user" description="Creates an account that can sign in immediately." submitLabel="Create user" submitting={mutation.isPending} error={mutation.error?.message} onSubmit={form.handleSubmit((v) => mutation.mutate(v))}>
      <Field label="Full name" htmlFor="user-name" error={errors.fullName?.message}><Input id="user-name" autoFocus aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? "user-name-error" : undefined} {...form.register("fullName")} /></Field>
      <Field label="Email" htmlFor="user-email" error={errors.email?.message}><Input id="user-email" type="email" autoComplete="off" aria-invalid={!!errors.email} aria-describedby={errors.email ? "user-email-error" : undefined} {...form.register("email")} /></Field>
      <Field label="Temporary password" htmlFor="user-password" error={errors.password?.message} hint="At least 6 characters"><Input id="user-password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} aria-describedby={errors.password ? "user-password-error" : undefined} {...form.register("password")} /></Field>
      <Field label="Role" htmlFor="user-role"><Select id="user-role" {...form.register("role")}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select></Field>
    </FormDialog>
  );
}
