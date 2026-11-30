"use client";
import Link from "next/link";
import { ArrowUpRight, Layers, Server } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, PageHeader } from "@/components/ui/feedback";
import { Skeleton } from "@/components/ui/skeleton";
import { EnvBadge } from "@/components/ui/status";
import { useEnvironmentTree } from "./use-environment-tree";

export function EnvironmentsView() {
  const { tree, isLoading, error, refetch } = useEnvironmentTree();
  const withEnvs = tree.filter((p) => p.environments.length > 0);
  return (
    <>
      <PageHeader title="Environments" description="Every environment across your projects. Manage them from the project page." />
      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading ? (
        <div className="space-y-4" role="status" aria-label="Loading environments"><Skeleton className="h-32" /><Skeleton className="h-32" /></div>
      ) : withEnvs.length === 0 ? (
        <EmptyState icon={Layers} title="No environments yet" description="Open a project and add Development, Staging or Production." action={<Link className="text-sm font-medium text-primary hover:underline" href="/projects">Go to projects</Link>} />
      ) : (
        <div className="space-y-8">
          {withEnvs.map((p) => (
            <section key={p.idProject} aria-labelledby={`p-${p.idProject}`}>
              <h2 id={`p-${p.idProject}`} className="mb-3 text-sm font-semibold"><Link href={`/projects/${p.idProject}`} className="hover:text-primary hover:underline">{p.name}</Link></h2>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {p.environments.map((env) => (
                  <li key={env.idEnv}>
                    <Card className="relative p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-pop">
                      <EnvBadge name={env.name} />
                      <h3 className="mt-3 text-base font-semibold"><Link href={`/projects/${p.idProject}/environments/${env.idEnv}`} className="after:absolute after:inset-0 after:rounded-xl">{env.name}</Link></h3>
                      <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
                        <span className="flex items-center gap-1.5"><Server className="size-3.5" aria-hidden />{env._count?.servers ?? 0} servers</span><ArrowUpRight className="size-4" aria-hidden />
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
