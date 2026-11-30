"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Activity, Eye, EyeOff, Gauge, Layers, ShieldCheck } from "lucide-react";
import { authApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
import { qk } from "@/lib/query-keys";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Brand } from "@/components/layout/brand";

// Mirrors the backend CreateAuthDto: valid email, password of at least 6 characters.
const schema = z.object({
  email: z.string().min(1, "Email is required").email("Please provide a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters long"),
});
type Values = z.infer<typeof schema>;

/** Only same-origin relative paths are accepted, so the "next" parameter cannot be used for open redirects. */
function safeNext(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

const highlights = [
  { icon: Gauge, title: "Live utilisation", text: "CPU, memory and disk history with average and peak per time bucket." },
  { icon: Layers, title: "Every environment", text: "Projects, environments, servers and applications in one place." },
  { icon: ShieldCheck, title: "Alert thresholds", text: "Warning and critical levels per server, with full alert history." },
];

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showPassword, setShowPassword] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  async function onSubmit(values: Values) {
    setFormError(null);
    try {
      const { user } = await authApi.login(values);
      queryClient.clear();
      queryClient.setQueryData(qk.session, { user });
      router.replace(safeNext());
    } catch (error) {
      setFormError(error instanceof ApiError ? (error.status === 401 ? "Invalid email or password." : error.message) : "Unable to sign in.");
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} className="mx-auto w-full max-w-sm">
          <Brand className="mb-10" />
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Access your infrastructure control center.</p>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
            {formError && (
              <div role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2.5 text-sm text-danger">{formError}</div>
            )}
            <Field label="Email" htmlFor="email" error={errors.email?.message}>
              <Input id="email" type="email" autoComplete="username" autoFocus placeholder="you@company.com" aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} {...register("email")} />
            </Field>
            <Field label="Password" htmlFor="password" error={errors.password?.message}>
              <div className="relative">
                <Input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" className="pr-10" aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} {...register("password")} />
                <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>
            <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{isSubmitting ? "Signing in…" : "Sign in"}</Button>
          </form>
        </motion.div>
      </main>

      <aside className="relative hidden overflow-hidden border-l border-border bg-card/40 lg:block" aria-hidden={false}>
        <div className="bg-grid absolute inset-0" />
        <div className="relative flex h-full flex-col justify-center px-16">
          <div className="mb-8 inline-flex size-12 items-center justify-center rounded-xl border border-border bg-card shadow-card"><Activity className="size-6 text-primary" /></div>
          <h2 className="max-w-md text-3xl font-semibold leading-tight tracking-tight">Know the state of your cloud, at a glance.</h2>
          <ul className="mt-10 max-w-md space-y-6">
            {highlights.map(({ icon: Icon, title, text }, i) => (
              <motion.li key={title} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.1, duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="flex gap-4">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary"><Icon className="size-4" /></span>
                <div><h3 className="text-sm font-medium">{title}</h3><p className="mt-0.5 text-sm text-muted-foreground">{text}</p></div>
              </motion.li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
