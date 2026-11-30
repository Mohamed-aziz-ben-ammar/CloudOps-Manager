import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden fill="none">
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path d="M9 20.5a4.5 4.5 0 0 1 .9-8.9A6 6 0 0 1 21.4 10.7 4.8 4.8 0 0 1 22 20.5" className="stroke-primary-foreground" strokeWidth="2" strokeLinecap="round" />
      <path d="M11 24l3-3 2.5 2L21 18" className="stroke-primary-foreground" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Brand({ collapsed, className }: { collapsed?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <BrandMark />
      {!collapsed && <span className="text-[15px] font-semibold tracking-tight">CloudOps<span className="text-muted-foreground"> Manager</span></span>}
    </div>
  );
}
