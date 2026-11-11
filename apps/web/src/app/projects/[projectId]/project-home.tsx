"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import {
  Panel,
  PanelLink,
  Pill,
  Stat as KeyNumber,
  localToday,
} from "@/components/ui/panel";
import type { FunctionReturnType } from "convex/server";
import type { ReactNode } from "react";
import { api } from "../../../../../../convex/_generated/api";
import { cn } from "@/lib/utils";
import { fieldLabel } from "./changes/change-review";
import { ProjectPage, type ProjectScope } from "./project-page";
import { milestoneTypeName } from "./milestone-phase";
import {
  ProjectTimeline,
  longDay,
  markerState,
  useMilestones,
} from "./project-timeline";
import { ProjectHeader } from "./project-header";

// The project home summarises work owned by other screens. It never edits:
// every item links to the screen where the work is done.

const MAX_ATTENTION = 6;
const DUE_SOON_DAYS = 14;

const stateLabels = {
  ready: "Ready",
  incomplete: "In progress",
  overdue: "Overdue",
  blocked: "Blocked",
  not_configured: "No required deliverables",
} as const;

const stateStyles = {
  ready:
    "border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400",
  incomplete: "border-border bg-muted text-muted-foreground",
  overdue:
    "border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  blocked: "border-destructive/30 bg-destructive/10 text-destructive",
  not_configured: "border-border bg-muted text-muted-foreground",
} as const;

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

// Local calendar date, so evening users west of UTC don't see tomorrow.
function todayString() {
  return localToday();
}

function addDays(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDay(day: string) {
  return dateFormat.format(new Date(`${day}T00:00:00`));
}

export function ProjectHome() {
  return (
    <ProjectPage header={(scope) => <ProjectHeader scope={scope} />}>
      {(scope) => <HomeBody scope={scope} />}
    </ProjectPage>
  );
}

function useHomeData(scope: ProjectScope) {
  const today = todayString();
  return {
    today,
    equipment: useQuery(api.projectRegister.list, scope),
    queue: useQuery(api.projectChanges.queue, scope),
    matrix: useQuery(api.projectDelivery.matrix, { ...scope, today }),
    readiness: useQuery(api.projectReview.readiness, { ...scope, today }),
    impact: useQuery(api.projectImpact.summary, scope),
    issues: useQuery(api.projectTransmittals.packages, scope),
    milestones: useMilestones(scope),
  };
}

function HomeBody({ scope }: { scope: ProjectScope }) {
  const data = useHomeData(scope);
  const base = `/projects/${scope.projectId}`;

  const deliverables = data.matrix
    ? [
        ...data.matrix.stages.flatMap((stage) => stage.deliverables),
        ...data.matrix.unstaged,
      ]
    : undefined;
  const pending = data.queue?.proposals.filter((p) => p.status === "pending");
  const overdue = deliverables?.filter((d) => d.overdue);

  return (
    <div className="mt-6 space-y-6">
      <ProjectTimeline
        data={data.milestones}
        scope={scope}
        stages={
          data.matrix?.stages.map((s) => ({ _id: s._id, name: s.name })) ?? []
        }
        today={data.today}
      />
      <section
        aria-label="Key numbers"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <Stat
          detail={
            data.equipment
              ? `${data.equipment.filter((row) => row.incomplete).length} with missing details`
              : undefined
          }
          href={`${base}/equipment`}
          label="Equipment items"
          value={data.equipment?.length}
        />
        <Stat
          detail={
            data.queue?.canReview
              ? "You are a named reviewer"
              : "Decided by a named reviewer"
          }
          href={`${base}/changes`}
          label="Changes waiting for review"
          tone={pending && pending.length > 0 ? "attention" : undefined}
          value={pending?.length}
        />
        <Stat
          detail={
            deliverables
              ? `${deliverables.length} deliverable${deliverables.length === 1 ? "" : "s"} tracked`
              : undefined
          }
          href={`${base}/delivery`}
          label="Deliverables overdue"
          tone={overdue && overdue.length > 0 ? "warning" : undefined}
          value={overdue?.length}
        />
        <Stat
          detail={
            data.impact
              ? data.impact.allClear
                ? "All linked impacts answered"
                : "Owners still need to answer"
              : undefined
          }
          href={`${base}/impact`}
          label="Change impacts open"
          tone={data.impact && !data.impact.allClear ? "attention" : undefined}
          value={data.impact?.unresolved}
        />
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 grid-cols-1 gap-6">
          <NeedsAttention
            base={base}
            deliverables={deliverables}
            pending={pending}
            readiness={data.readiness}
            today={data.today}
          />
          <StageReadiness base={base} readiness={data.readiness} />
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-6">
          <ComingUp
            base={base}
            deliverables={deliverables}
            milestones={data.milestones}
            today={data.today}
          />
          <RegisterCard base={base} equipment={data.equipment} />
          <IssuesCard base={base} issues={data.issues} />
        </div>
      </div>
    </div>
  );
}

function Card({
  title,
  link,
  children,
}: {
  title: string;
  link?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <Panel
      action={
        link ? <PanelLink href={link.href}>{link.label}</PanelLink> : undefined
      }
      className="h-full"
      title={title}
    >
      {children}
    </Panel>
  );
}

function Loading() {
  return (
    <p className="text-sm text-muted-foreground" role="status">
      Loading…
    </p>
  );
}

function Stat({
  label,
  value,
  detail,
  href,
  tone,
}: {
  label: string;
  value: number | undefined;
  detail?: string;
  href: string;
  tone?: "attention" | "warning";
}) {
  return (
    <KeyNumber
      href={href}
      label={label}
      note={detail}
      tone={
        tone === "warning"
          ? "danger"
          : tone === "attention"
            ? "attention"
            : "neutral"
      }
      value={value ?? "–"}
    />
  );
}

type Readiness =
  FunctionReturnType<typeof api.projectReview.readiness> | undefined;
type Queue = FunctionReturnType<typeof api.projectChanges.queue>;
type Matrix = FunctionReturnType<typeof api.projectDelivery.matrix>;
type Deliverable = Matrix["unstaged"][number];

function StageReadiness({
  base,
  readiness,
}: {
  base: string;
  readiness: Readiness;
}) {
  return (
    <Card
      link={{ href: `${base}/delivery`, label: "Open deliverables" }}
      title="Stage readiness"
    >
      {readiness === undefined ? (
        <Loading />
      ) : readiness.stages.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No stages yet.{" "}
          <Link className="text-primary underline" href={`${base}/delivery`}>
            Start from a stage template
          </Link>{" "}
          to plan deliverables by design stage.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {readiness.stages.map((stage) => {
            const reasons = stage.deliverables
              .flatMap((row) =>
                row.reasons
                  .filter((reason) => reason.kind !== "not_accepted")
                  .map((reason) => `${row.title}: ${reason.text}`),
              )
              .slice(0, 2);
            return (
              <li className="py-3 first:pt-0 last:pb-0" key={stage.stageId}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">{stage.name}</p>
                  <span className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                    {stage.requiredCount > 0
                      ? `${stage.acceptedCount} of ${stage.requiredCount} accepted`
                      : null}
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-xs font-medium",
                        stateStyles[stage.state],
                      )}
                    >
                      {stateLabels[stage.state]}
                    </span>
                  </span>
                </div>
                {stage.requiredCount > 0 ? (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{
                        width: `${(stage.acceptedCount / stage.requiredCount) * 100}%`,
                      }}
                    />
                  </div>
                ) : null}
                {reasons.length > 0 ? (
                  <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                    {reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {readiness ? (
        <p className="mt-3 text-xs text-muted-foreground">{readiness.note}</p>
      ) : null}
    </Card>
  );
}

const attentionKinds = {
  review: { label: "Review", tone: "info", dot: "bg-primary" },
  overdue: { label: "Overdue", tone: "danger", dot: "bg-destructive" },
  returned: { label: "Returned", tone: "attention", dot: "bg-amber-500" },
  soon: { label: "Due soon", tone: "neutral", dot: "bg-muted-foreground/50" },
  blocker: { label: "Blocked", tone: "danger", dot: "bg-destructive" },
} as const;

function NeedsAttention({
  base,
  pending,
  deliverables,
  readiness,
  today,
}: {
  base: string;
  pending: Queue["proposals"] | undefined;
  deliverables: Deliverable[] | undefined;
  readiness: Readiness;
  today: string;
}) {
  if (
    pending === undefined ||
    deliverables === undefined ||
    readiness === undefined
  )
    return (
      <Card title="Needs attention">
        <Loading />
      </Card>
    );

  const soon = addDays(today, DUE_SOON_DAYS);
  const items: {
    key: string;
    text: string;
    href: string;
    kind: "review" | "overdue" | "returned" | "soon" | "blocker";
  }[] = [];
  for (const change of pending)
    items.push({
      key: `change-${change._id}`,
      text: `${change.equipment?.label ?? "Equipment"} · ${fieldLabel(change)} change`,
      href: `${base}/changes`,
      kind: "review",
    });
  for (const row of deliverables) {
    if (row.overdue)
      items.push({
        key: `overdue-${row._id}`,
        text: `${row.title} · due ${formatDay(row.dueDate!)}`,
        href: `${base}/delivery`,
        kind: "overdue",
      });
    else if (row.workStatus === "returned")
      items.push({
        key: `returned-${row._id}`,
        text: `${row.title} · returned by its reviewer`,
        href: `${base}/delivery`,
        kind: "returned",
      });
    else if (
      row.dueDate &&
      row.dueDate <= soon &&
      row.workStatus !== "accepted"
    )
      items.push({
        key: `soon-${row._id}`,
        text: `${row.title} · due ${formatDay(row.dueDate)}`,
        href: `${base}/delivery`,
        kind: "soon",
      });
  }
  for (const stage of readiness.stages)
    for (const row of stage.deliverables)
      for (const reason of row.reasons)
        if (reason.kind === "blocker")
          items.push({
            key: `blocker-${row.deliverableId}-${reason.text}`,
            text: `${row.title}: ${reason.text}`,
            href: `${base}/delivery`,
            kind: "blocker",
          });

  return (
    <Card title="Needs attention">
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing waiting. No pending changes, overdue or returned deliverables,
          or open blockers.
        </p>
      ) : (
        <>
          <ul className="-mx-5 -my-1 divide-y divide-border/70 sm:-mx-6">
            {items.slice(0, MAX_ATTENTION).map((item) => {
              const meta = attentionKinds[item.kind];
              return (
                <li key={item.key}>
                  <Link
                    className="group flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-secondary/60 sm:px-6"
                    href={item.href}
                  >
                    <span
                      className={cn("size-2 shrink-0 rounded-full", meta.dot)}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm group-hover:text-primary">
                      {item.text}
                    </span>
                    <Pill tone={meta.tone}>{meta.label}</Pill>
                  </Link>
                </li>
              );
            })}
          </ul>
          {items.length > MAX_ATTENTION ? (
            <p className="mt-3 text-xs text-muted-foreground">
              And {items.length - MAX_ATTENTION} more on the{" "}
              <Link
                className="text-primary hover:underline"
                href={`${base}/delivery`}
              >
                Deliverables
              </Link>{" "}
              and{" "}
              <Link
                className="text-primary hover:underline"
                href={`${base}/changes`}
              >
                Changes
              </Link>{" "}
              tabs.
            </p>
          ) : null}
        </>
      )}
    </Card>
  );
}

type MilestoneList = FunctionReturnType<typeof api.projectMilestones.list>;

const COMING_UP_DAYS = 30;

function ComingUp({
  base,
  milestones,
  deliverables,
  today,
}: {
  base: string;
  milestones: MilestoneList | undefined;
  deliverables: Deliverable[] | undefined;
  today: string;
}) {
  if (milestones === undefined || deliverables === undefined)
    return (
      <Card title="Coming up (next 30 days)">
        <Loading />
      </Card>
    );
  const limit = addDays(today, COMING_UP_DAYS);
  const rows: {
    key: string;
    date: string;
    text: string;
    href: string;
    missed?: boolean;
  }[] = [];
  for (const m of milestones.milestones) {
    if (m.status === "done" || m.date > limit) continue;
    rows.push({
      key: m._id,
      date: m.date,
      text: `${milestoneTypeName(m)}: ${m.title}`,
      href: base,
      missed: markerState(m, today) === "missed",
    });
  }
  for (const visit of milestones.visits)
    if (visit.plannedDate >= today && visit.plannedDate <= limit)
      rows.push({
        key: visit._id,
        date: visit.plannedDate,
        text: `Site visit: ${visit.title}`,
        href: `${base}/visits`,
      });
  for (const row of deliverables)
    if (
      row.dueDate &&
      row.dueDate >= today &&
      row.dueDate <= limit &&
      row.workStatus !== "accepted"
    )
      rows.push({
        key: row._id,
        date: row.dueDate,
        text: `Due: ${row.title}`,
        href: `${base}/delivery`,
      });
  rows.sort((a, b) => a.date.localeCompare(b.date));
  return (
    <Card title="Coming up (next 30 days)">
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing dated in the next 30 days.
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.slice(0, 8).map((row) => (
            <li className="flex gap-3 text-sm" key={row.key}>
              <span
                className={cn(
                  "w-24 shrink-0 text-xs tabular-nums",
                  row.missed
                    ? "font-medium text-destructive"
                    : "text-muted-foreground",
                )}
              >
                {longDay(row.date)}
              </span>
              <span className={cn(row.missed && "text-destructive")}>
                {row.text}
                {row.missed ? " (date passed)" : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function RegisterCard({
  base,
  equipment,
}: {
  base: string;
  equipment: FunctionReturnType<typeof api.projectRegister.list> | undefined;
}) {
  const byDiscipline = new Map<string, number>();
  for (const row of equipment ?? []) {
    const key = row.discipline?.trim() || "No discipline";
    byDiscipline.set(key, (byDiscipline.get(key) ?? 0) + 1);
  }
  const incomplete = (equipment ?? []).filter((row) => row.incomplete).length;
  return (
    <Card
      link={{ href: `${base}/equipment`, label: "Open equipment" }}
      title="Equipment"
    >
      {equipment === undefined ? (
        <Loading />
      ) : equipment.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No equipment yet. Import a schedule or add items by hand.
        </p>
      ) : (
        <>
          <ul className="space-y-2.5">
            {[...byDiscipline.entries()]
              .sort((x, y) => y[1] - x[1])
              .slice(0, 5)
              .map(([name, count]) => (
                <li key={name}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span
                      className={cn(
                        name === "No discipline" && "text-muted-foreground",
                      )}
                    >
                      {name}
                    </span>
                    <span className="readout text-xs text-muted-foreground">
                      {count}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-primary/60"
                      style={{ width: `${(count / equipment.length) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
          </ul>
          {incomplete > 0 ? (
            <p className="mt-3 text-[13px] text-amber-700 dark:text-amber-300">
              {incomplete} item{incomplete === 1 ? "" : "s"} missing a room,
              system or discipline.
            </p>
          ) : null}
        </>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          className="inline-flex h-8 items-center rounded-lg border border-border px-3 text-[13px] font-medium transition-colors hover:bg-secondary"
          href={`${base}/import`}
        >
          Import schedule
        </Link>
        <Link
          className="inline-flex h-8 items-center rounded-lg border border-border px-3 text-[13px] font-medium transition-colors hover:bg-secondary"
          href={`${base}/equipment`}
        >
          Search equipment
        </Link>
      </div>
    </Card>
  );
}

function IssuesCard({
  base,
  issues,
}: {
  base: string;
  issues:
    FunctionReturnType<typeof api.projectTransmittals.packages> | undefined;
}) {
  const latest = issues?.packages[0];
  const sent = latest?.transmittals[0];
  return (
    <Card
      link={{ href: `${base}/issues`, label: "Open packages" }}
      title="Issue packages"
    >
      {issues === undefined ? (
        <Loading />
      ) : !latest ? (
        <p className="text-sm text-muted-foreground">
          Nothing issued yet. Packages are assembled from accepted deliverable
          revisions.
        </p>
      ) : (
        <div className="text-sm">
          <p className="font-medium">
            #{latest.number} {latest.title}
          </p>
          <p className="mt-0.5 text-muted-foreground">
            {latest.purpose} · {latest.items.length} item
            {latest.items.length === 1 ? "" : "s"} ·{" "}
            {sent
              ? `logged as sent ${dateFormat.format(sent.sentAt)}`
              : "not logged as sent yet"}
          </p>
          {issues.packages.length > 1 ? (
            <p className="mt-2 text-xs text-muted-foreground">
              {issues.packages.length} packages in total.
            </p>
          ) : null}
        </div>
      )}
    </Card>
  );
}
