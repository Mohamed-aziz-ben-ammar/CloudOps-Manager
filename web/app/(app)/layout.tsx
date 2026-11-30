import { Suspense } from "react";
import { AuthGate } from "@/components/layout/auth-context";
import { AppShell } from "@/components/layout/app-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div
          className="flex min-h-dvh items-center justify-center"
          role="status"
          aria-label="Loading your workspace"
        >
          Loading your workspace...
        </div>
      }
    >
      <AuthGate>
        <AppShell>{children}</AppShell>
      </AuthGate>
    </Suspense>
  );
}