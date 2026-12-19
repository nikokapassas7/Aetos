"use client";

import { ChevronRight, MapPin } from "lucide-react";
import Link from "next/link";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../../../../convex/_generated/api";
import { Pill } from "@/components/ui/panel";

export type ProjectSummary = FunctionReturnType<
  typeof api.workspace.overview
>["projects"][number];

const statusLabels = {
  active: "Active",
  on_hold: "On hold",
  closed: "Closed",
} as Record<string, string>;

/** One project in a list: identity, baseline state and what needs attention. */
export function ProjectRow({
  project,
  compact = false,
}: {
  project: ProjectSummary;
  compact?: boolean;
}) {
  const baseline = project.baselineLabel;
  const attention = [
    project.pendingChanges
      ? `${project.pendingChanges} ${project.pendingChanges === 1 ? "change" : "changes"} to review`
      : null,
    project.overdueDeliverables
      ? `${project.overdueDeliverables} overdue`
      : null,
  ].filter(Boolean);
  return (
    <Link
      className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-secondary/60 sm:px-6"
      href={`/projects/${project._id}`}
    >
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold group-hover:text-primary">
            {project.name}
          </span>
          {project.status !== "active" ? (
            <Pill>{statusLabels[project.status] ?? project.status}</Pill>
          ) : null}
          {!project.canEdit ? <Pill>View only</Pill> : null}
        </span>
        <span className="mt-1 flex items-center gap-1.5 truncate text-[13px] text-muted-foreground">
          {project.number ? (
            <span className="readout text-xs">{project.number}</span>
          ) : null}
          {project.number ? <span aria-hidden="true">·</span> : null}
          <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate">{project.siteName}</span>
          {project.segment ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{project.segment}</span>
            </>
          ) : null}
        </span>
        {compact ? (
          <span className="mt-2 flex flex-wrap gap-1.5">
            <Pill tone={baseline ? "good" : "neutral"}>
              {baseline ? `${baseline} baseline` : "Not baselined"}
            </Pill>
            {attention.length ? (
              <Pill tone="info">{attention.join(" · ")}</Pill>
            ) : null}
          </span>
        ) : null}
      </span>
      {!compact ? (
        <>
          <span className="hidden w-56 shrink-0 md:block">
            <span className="block truncate text-[13px] font-medium">
              {baseline ? `${baseline} baseline` : "Not baselined"}
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              {baseline ? "Changes go through review" : "Edits save directly"}
            </span>
          </span>
          <span className="hidden w-24 shrink-0 text-right lg:block">
            <span className="readout block text-sm">{project.equipment}</span>
            <span className="block text-xs text-muted-foreground">
              equipment
            </span>
          </span>
          <span className="hidden w-48 shrink-0 justify-end sm:flex">
            {attention.length ? (
              <Pill tone="info">{attention.join(" · ")}</Pill>
            ) : project.equipment === 0 ? (
              <Pill>Not started</Pill>
            ) : (
              <Pill tone="good">All clear</Pill>
            )}
          </span>
        </>
      ) : null}
      <ChevronRight
        aria-hidden="true"
        className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
      />
    </Link>
  );
}
