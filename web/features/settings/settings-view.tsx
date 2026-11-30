"use client";
import * as React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { usersApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { notifySuccess } from "@/lib/notify";
import { useAuth } from "@/components/layout/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { RoleBadge } from "@/components/ui/status";

const schema = z.object({
  fullName: z.string().trim().min(1, "Full name is required"),
  email: z.string().min(1, "Email is required").email("Please provide a valid email address"),
  password: z.string().refine((v) => v === "" || v.length >= 6, "Password must be at least 6 characters long"),
});
type Values = z.infer<typeof schema>;

export function SettingsView() {
  const user = useAuth();
  const queryClient = useQueryClient();
  const form = useForm<Values>({ resolver: zodResolver(schema), values: { fullName: user.fullName, email: user.email, password: "" } });
  const { errors, isDirty } = form.formState;

  const mutation = useMutation({
    mutationFn: (v: Values) => usersApi.updateProfile({ fullName: v.fullName, email: v.email, ...(v.password ? { password: v.password } : {}) }),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: qk.session }); notifySuccess("Profile updated"); },
  });

  return (
    <>
      <PageHeader title="Settings" description="Your account. Theme is available from the toolbar." />
      <div className="grid max-w-3xl gap-6">
        <Card>
          <CardHeader><div><CardTitle>Profile</CardTitle><CardDescription>Your name and sign-in email.</CardDescription></div><RoleBadge role={user.role} /></CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} noValidate className="space-y-4">
              <Field label="Full name" htmlFor="profile-name" error={errors.fullName?.message}><Input id="profile-name" aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? "profile-name-error" : undefined} {...form.register("fullName")} /></Field>
              <Field label="Email" htmlFor="profile-email" error={errors.email?.message}><Input id="profile-email" type="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? "profile-email-error" : undefined} {...form.register("email")} /></Field>
              <Field label="New password" htmlFor="profile-password" error={errors.password?.message} hint="Leave empty to keep your current password."><Input id="profile-password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} aria-describedby={errors.password ? "profile-password-error" : undefined} {...form.register("password")} /></Field>
              {mutation.error && <p role="alert" className="text-sm text-danger">{mutation.error.message}</p>}
              <div className="flex justify-end"><Button type="submit" loading={mutation.isPending} disabled={!isDirty}>Save changes</Button></div>
            </form>
          </CardContent>
        </Card>
        <p className="text-xs text-muted-foreground">Your role can only be changed by an administrator.</p>
      </div>
    </>
  );
}
