"use client";
import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authApi } from "@/lib/api/endpoints";
import { ApiError, UNAUTHORIZED_EVENT } from "@/lib/api/client";
import { qk } from "@/lib/query-keys";
import type { SessionUser } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Brand } from "./brand";

const AuthContext = React.createContext<SessionUser | null>(null);

export function useAuth(): SessionUser {
  const user = React.useContext(AuthContext);
  if (!user) throw new Error("useAuth must be used inside <AuthGate>");
  return user;
}

export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return React.useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      await queryClient.cancelQueries();
      router.replace("/login");
    }
  }, [router, queryClient]);
}

/**
 * Validates the session against the backend before rendering the app and reacts to any 401 coming
 * from API calls (expired or invalid JWT): the cookie is already cleared by the /bff layer.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const handled = React.useRef(false);

  const session = useQuery({ queryKey: qk.session, queryFn: authApi.session, staleTime: 60_000, retry: false });

  const expire = React.useCallback(() => {
    if (handled.current) return;
    handled.current = true;
    void queryClient.cancelQueries();
    toast.info("Your session has ended. Please sign in again.");
    router.replace(pathname && pathname !== "/" ? `/login?next=${encodeURIComponent(pathname)}` : "/login");
  }, [pathname, queryClient, router]);

  React.useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, expire);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, expire);
  }, [expire]);

  React.useEffect(() => {
    if (session.error instanceof ApiError && session.error.status === 401) expire();
  }, [session.error, expire]);

  if (session.data?.user) {
    return <AuthContext.Provider value={session.data.user}>{children}</AuthContext.Provider>;
  }

  if (session.isError && !(session.error instanceof ApiError && session.error.status === 401)) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <Brand />
        <p className="max-w-sm text-sm text-muted-foreground" role="alert">{session.error.message}</p>
        <Button onClick={() => void session.refetch()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh items-center justify-center" role="status" aria-label="Loading your workspace">
      <div className="flex flex-col items-center gap-4">
        <Brand />
        <Skeleton className="h-1 w-32" />
      </div>
    </div>
  );
}
