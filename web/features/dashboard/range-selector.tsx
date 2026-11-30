"use client";
import { motion } from "motion/react";
import { DASHBOARD_RANGES, type DashboardRange } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const labels: Record<DashboardRange, { short: string; long: string }> = {
  "1h": { short: "1h", long: "1 hour" },
  "6h": { short: "6h", long: "6 hours" },
  "24h": { short: "24h", long: "24 hours" },
  "7d": { short: "7d", long: "7 days" },
};

export function RangeSelector({ value, onChange }: { value: DashboardRange; onChange: (r: DashboardRange) => void }) {
  return (
    <div role="radiogroup" aria-label="Time range" className="inline-flex rounded-lg border border-border bg-card p-0.5 shadow-card">
      {DASHBOARD_RANGES.map((range) => {
        const active = range === value;
        return (
          <button key={range} role="radio" aria-checked={active} aria-label={labels[range].long} type="button" onClick={() => onChange(range)}
            className={cn("relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors", active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
            {active && <motion.span layoutId="range-pill" className="absolute inset-0 rounded-md bg-primary" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className="relative">{labels[range].short}</span>
          </button>
        );
      })}
    </div>
  );
}
