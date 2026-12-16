"use client";

import { useQuery } from "convex/react";
import {
  ArrowRight,
  CalendarClock,
  ClipboardCheck,
  FileUp,
  FolderPlus,
  Undo2,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { PageHeading, WorkspaceShell } from "@/components/workspace-shell";
import {
  Panel,
  PanelLink,
  Pill,
  daysFrom,
  formatDay,
  localToday,
} from "@/components/ui/panel";
import { ProjectRow } from "./projects/project-row";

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
  const overview = useQuery(api.workspace.overview, { firmId, today });
  const myWork = useQuery(api.projectDelivery.myWork, { firmId, today });

  const loading = overview === undefined || myWork === undefined;
  const projects = overview?.projects ?? [];
  const active = projects.filter((project) => project.status === "active");
  const reviews = (overview?.reviews ?? []).filter((review) => !review.own);
  const ownReviews = (overview?.reviews ?? []).filter((review) => review.own);
  const returned = overview?.returned ?? [];
  const deliverables = [...(myWork ?? [])].sort(
    (a, b) =>
      Number(b.overdue) - Number(a.overdue) ||
      (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"),
  );
  const overdue = deliverables.filter((item) => item.overdue).length;
  const waiting = reviews.length + ownReviews.length + returned.length;

  return (
    <WorkspaceShell active="home" crumbs={[{ label: "Home" }]}>
      <PageHeading
        description="What needs you across your projects today."
        eyebrow={firmName}
        title={firstName ? `${greeting()}, ${firstName}` : "Home"}
      />
      {loading ? (
        <p className="mt-8 text-sm text-muted-foreground" role="status">
          Loading your work…
        </p>
      ) : projects.length === 0 ? (
        <FirstProject />
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Panel
              description="Changes to approve, edit or return."
              className="h-full"
              title={waiting ? `Waiting on you (${waiting})` : "Waiting on you"}
              bodyClassName="p-0 sm:p-0"
            >
              {waiting === 0 ? (
                <div className="px-5 py-6 sm:px-6">
                  <p className="text-sm text-muted-foreground">
                    You’re all caught up. New change proposals for projects you
                    review will appear here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border/70">
                  {[
                    ...returned.map((item) => (
                      <WorkItem
                        href={`/projects/${item.projectId}/changes`}
                        icon={Undo2}
                        key={item.proposalId}
                        meta={item.projectName}
                        tag={<Pill tone="attention">Returned to you</Pill>}
                        title={`${item.equipment} · ${item.field}`}
                        detail={
                          item.reason
                            ? `${item.decidedBy ?? "Reviewer"}: ${item.reason}`
                            : undefined
                        }
                      />
                    )),
                    ...[...reviews, ...ownReviews].map((item) => (
                      <WorkItem
                        href={`/projects/${item.projectId}/changes`}
                        icon={UserCheck}
                        key={item.proposalId}
                        meta={`${item.projectName} · proposed by ${item.proposedBy}`}
                        tag={
                          item.own ? (
                            <Pill>Your own proposal</Pill>
                          ) : (
                            <Pill tone="info">Review</Pill>
                          )
                        }
                        title={`${item.equipment} · ${item.field} → ${formatValue(item.value, item.unit)}`}
                      />
                    )),
                  ].slice(0, 6)}
                  {waiting > 6 ? (
                    <MoreRow
                      text={`And ${waiting - 6} more on each project’s Changes tab`}
                    />
                  ) : null}
                </ul>
              )}
            </Panel>

            <Panel
              description={
                overdue
                  ? `${overdue} overdue, shown first.`
                  : "Ones you own or review."
              }
              className="h-full"
              title={
                deliverables.length
                  ? `Your deliverables (${deliverables.length})`
                  : "Your deliverables"
              }
              bodyClassName="p-0 sm:p-0"
            >
              {deliverables.length === 0 ? (
                <div className="px-5 py-6 sm:px-6">
                  <p className="text-sm text-muted-foreground">
                    Nothing is assigned to you. Owners and reviewers are set on
                    each project’s Deliverables tab.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border/70">
                  {deliverables.slice(0, 6).map((item) => {
                    const days = item.dueDate
                      ? daysFrom(today, item.dueDate)
                      : undefined;
                    return (
                      <WorkItem
                        href={`/projects/${item.projectId}/delivery/${item.deliverableId}`}
                        icon={
                          item.roles.includes("reviewer") &&
                          item.workStatus === "submitted"
                            ? ClipboardCheck
                            : CalendarClock
                        }
                        key={item.deliverableId}
                        meta={`${item.projectName}${item.stageName ? ` · ${item.stageName}` : ""} · ${item.roles
                          .map((role) =>
                            role === "owner" ? "Owner" : "Reviewer",
                          )
                          .join(" and ")}`}
                        tag={
                          item.dueDate ? (
                            <Pill
                              tone={
                                item.overdue
                                  ? "danger"
                                  : days !== undefined && days <= 7
                                    ? "attention"
                                    : "neutral"
                              }
                            >
                              {item.overdue
                                ? `Overdue · ${formatDay(item.dueDate)}`
                                : `Due ${formatDay(item.dueDate)}`}
                            </Pill>
                          ) : (
                            <Pill>No due date</Pill>
                          )
                        }
                        title={item.title}
                      />
                    );
                  })}
                  {deliverables.length > 6 ? (
                    <MoreRow
                      text={`And ${deliverables.length - 6} more on each project’s Deliverables tab`}
                    />
                  ) : null}
                </ul>
              )}
            </Panel>
          </div>

          <Panel
            action={
              <PanelLink href="/projects">
                {projects.length > 6
                  ? `All ${projects.length} projects`
                  : "All projects"}
              </PanelLink>
            }
            bodyClassName="p-0 sm:p-0"
            className="mt-5"
            title={`Projects (${active.length} active)`}
          >
            <ul className="divide-y divide-border/70">
              {projects.slice(0, 6).map((project) => (
                <li key={project._id}>
                  <ProjectRow project={project} today={today} />
                </li>
              ))}
            </ul>
          </Panel>
        </>
      )}
    </WorkspaceShell>
  );
}

function MoreRow({ text }: { text: string }) {
  return (
    <li className="px-5 py-3 text-[13px] text-muted-foreground sm:px-6">
      {text}
    </li>
  );
}

function WorkItem({
  href,
  icon: Icon,
  title,
  meta,
  detail,
  tag,
}: {
  href: string;
  icon: typeof ArrowRight;
  title: string;
  meta: string;
  detail?: string;
  tag?: React.ReactNode;
}) {
  return (
    <li>
      <Link
        className="group flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-secondary/60 sm:px-6"
        href={href}
      >
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-sm font-medium break-words group-hover:text-primary">
            {title}
          </span>
          <span className="mt-0.5 line-clamp-2 block text-[13px] text-muted-foreground">
            {meta}
          </span>
          {detail ? (
            <span className="mt-1 block text-[13px] text-foreground/80">
              {detail}
            </span>
          ) : null}
        </span>
        {tag ? <span className="shrink-0">{tag}</span> : null}
      </Link>
    </li>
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
      title: "Name a reviewer",
      detail: "The person who approves engineering values.",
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
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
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
