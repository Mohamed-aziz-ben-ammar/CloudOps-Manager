"use client";
import * as React from "react";
import { Select } from "@/components/ui/form";
import type { DashboardFilters, DashboardFilterValue } from "@/lib/api/types";

interface Props {
  filters: DashboardFilters | undefined;
  value: DashboardFilterValue;
  onChange: (value: DashboardFilterValue) => void;
}

/** Project and environment selectors fed by GET /dashboard/filters. */
export function FilterBar({ filters, value, onChange }: Props) {
  const projects = filters?.projects ?? [];
  const selectedProject = projects.find((p) => p.idProject === value.projectId);
  const environments = selectedProject
    ? selectedProject.environments.map((e) => ({ id: e.idEnv, label: e.name }))
    : projects.flatMap((p) => p.environments.map((e) => ({ id: e.idEnv, label: `${p.name} / ${e.name}` })));

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="w-44">
        <label htmlFor="filter-project" className="sr-only">Filter by project</label>
        <Select id="filter-project" value={value.projectId ?? ""} disabled={!filters}
          onChange={(e) => onChange({ projectId: e.target.value || undefined, environmentId: undefined })}>
          <option value="">All projects</option>
          {projects.map((p) => <option key={p.idProject} value={p.idProject}>{p.name}</option>)}
        </Select>
      </div>
      <div className="w-52">
        <label htmlFor="filter-environment" className="sr-only">Filter by environment</label>
        <Select id="filter-environment" value={value.environmentId ?? ""} disabled={!filters}
          onChange={(e) => onChange({ projectId: value.projectId, environmentId: e.target.value || undefined })}>
          <option value="">All environments</option>
          {environments.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
        </Select>
      </div>
    </div>
  );
}
