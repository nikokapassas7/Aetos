"use client";

import { useQuery } from "convex/react";
import { ArrowRight, FileUp, FolderPlus, UserCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { PageHeading, WorkspaceShell } from "@/components/workspace-shell";
import { daysFrom, formatDay, localToday } from "@/components/ui/panel";
import { CapacityView } from "./capacity-view";
import { OrgChart, type Todo } from "./org-chart";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button-variants";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function formatValue(value: string | number | boolean, unit?: string) {
  const text =
    typeof value === "boolean" ? (value ? "Yes" : "No") : String(value);
  return unit ? `${text} ${unit}` : text;
}

/**
 * The signed-in Home: what needs this person across every project they can
 * open. Each item links to the screen that owns the work.
 */
export function WorkspaceHome({
  firmId,
  firmName,
  firstName,
}: {
  firmId: Id<"firms">;
  firmName: string;
  firstName?: string;
}) {
  const today = localToday();
  const [view, setView] = useState<"org" | "capacity">("org");
  const overview = useQuery(api.workspace.overview, { firmId, today });
  const myWork = useQuery(api.projectDelivery.myWork, { firmId, today });

  const loading = overview === undefined || myWork === undefined;
  const projects = overview?.projects ?? [];
  const reviews = (overview?.reviews ?? []).filter((review) => !review.own);
  const returned = overview?.returned ?? [];
  const deliverables = [...(myWork ?? [])].sort(
    (a, b) =>
      Number(b.overdue) - Number(a.overdue) ||
      (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"),
  );

  // What waits on this person, by project, for the org chart's bubbles.
  const todos = new Map<string, Todo[]>();
  const add = (projectId: string, todo: Todo) =>
    todos.set(projectId, [...(todos.get(projectId) ?? []), todo]);
  for (const item of returned)
    add(item.projectId, {
      key: item.proposalId,
      text: `Fix returned change on ${item.equipment} · ${item.field}`,
      href: `/projects/${item.projectId}/changes`,
    });
  for (const item of reviews)
    add(item.projectId, {
      key: item.proposalId,
      text: `Review ${item.field.toLowerCase()} change on ${item.equipment} → ${formatValue(item.value, item.unit)}`,
      href: `/projects/${item.projectId}/changes`,
    });
  for (const item of deliverables) {
    const reviewing =
      item.roles.includes("reviewer") && item.workStatus === "submitted";
    const days = item.dueDate ? daysFrom(today, item.dueDate) : undefined;
    if (!reviewing && (days === undefined || days > 14)) continue;
    add(item.projectId, {
      key: item.deliverableId,
      text: reviewing
        ? `Review submitted deliverable: ${item.title}`
        : `${item.title} ${item.overdue ? `overdue since ${formatDay(item.dueDate)}` : `due ${formatDay(item.dueDate)}`}`,
      href: `/projects/${item.projectId}/delivery/${item.deliverableId}`,
    });
  }

  return (
    <WorkspaceShell active="home" crumbs={[{ label: "Home" }]}>
      <PageHeading title={firstName ? `${greeting()}, ${firstName}` : "Home"} />
      {loading ? (
        <p className="mt-8 text-sm text-muted-foreground" role="status">
          Loading your work…
        </p>
      ) : projects.length === 0 ? (
        <FirstProject />
      ) : (
        <>
          <ViewSwitch onChange={setView} value={view} />
          {view === "org" ? (
            <OrgChart
              firmName={firmName}
              overview={overview!}
              today={today}
              todos={todos}
            />
          ) : (
            <CapacityView firmId={firmId} today={today} />
          )}
        </>
      )}
    </WorkspaceShell>
  );
}

const VIEWS = [
  { key: "org", label: "Org chart" },
  { key: "capacity", label: "Capacity" },
] as const;

/** Switch between the org chart and capacity planning on Home. */
function ViewSwitch({
  value,
  onChange,
}: {
  value: "org" | "capacity";
  onChange: (value: "org" | "capacity") => void;
}) {
  return (
    <div
      aria-label="Home view"
      className="mt-6 inline-flex self-start rounded-xl border border-border bg-card p-1 shadow-[var(--shadow-1)]"
      role="tablist"
    >
      {VIEWS.map((v) => (
        <button
          aria-selected={value === v.key}
          className={cn(
            "min-h-9 rounded-lg px-4 text-sm font-medium transition-colors duration-150",
            value === v.key
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
          )}
          key={v.key}
          onClick={() => onChange(v.key)}
          role="tab"
          type="button"
        >
          {v.label}
        </button>
      ))}
    </div>
  );
}

function FirstProject() {
  const steps = [
    {
      icon: FolderPlus,
      title: "Create a project",
      detail: "Name, site and project number.",
    },
    {
      icon: FileUp,
      title: "Bring in the equipment schedule",
      detail: "Import a CSV export or add items by hand.",
    },
    {
      icon: UserCheck,
      title: "Baseline the record",
      detail: "At IFC, lock it so changes need a lead's approval.",
    },
  ];
  return (
    <section className="relative mt-8 overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]">
      <div className="absolute inset-0 bg-[url('/brand/aurora-hero.jpg')] bg-cover bg-center opacity-25" />
      <div className="relative grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em]">
            Start your first project
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            Aetos Flow keeps each project’s current equipment and specifications
            by room and system, with the document each value came from.
          </p>
          <Link
            className={buttonVariants({ size: "lg", className: "mt-6" })}
            href="/projects?new=1"
          >
            Create a project
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <ol className="grid gap-3">
          {steps.map((step, index) => (
            <li
              className="flex items-start gap-3 rounded-xl border border-border bg-background/80 p-4 backdrop-blur"
              key={step.title}
            >
              <span className="readout grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-sm text-primary">
                {index + 1}
              </span>
              <span>
                <span className="block text-sm font-semibold">
                  {step.title}
                </span>
                <span className="block text-[13px] text-muted-foreground">
                  {step.detail}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
