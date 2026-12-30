"use client";

import type { FunctionReturnType } from "convex/server";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { api } from "../../../../convex/_generated/api";
import { cn } from "@/lib/utils";
import { daysFrom, formatDay } from "@/components/ui/panel";

type Overview = FunctionReturnType<typeof api.workspace.overview>;
type Project = Overview["projects"][number];
type Health = Project["health"];

export type Todo = { key: string; text: string; href: string };

const HEALTH: Record<Health, { label: string; dot: string; pill: string }> = {
  on_track: {
    label: "On track",
    dot: "bg-emerald-500 shadow-[0_0_0_3px_rgb(16_185_129/0.18)]",
    pill: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  at_risk: {
    label: "At risk",
    dot: "bg-amber-500 shadow-[0_0_0_3px_rgb(245_158_11/0.2)]",
    pill: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  planning: {
    label: "Planning",
    dot: "bg-muted-foreground/70 shadow-[0_0_0_3px_var(--secondary)]",
    pill: "bg-secondary text-secondary-foreground",
  },
  paused: {
    label: "On hold",
    dot: "bg-muted-foreground shadow-[0_0_0_3px_var(--secondary)]",
    pill: "bg-secondary text-muted-foreground",
  },
};
const ORDER: Health[] = ["on_track", "at_risk", "planning", "paused"];

function initials(name: string) {
  return name
    .replace(/\(.*?\)/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");
}

function Chevron({ open, className }: { open: boolean; className?: string }) {
  return (
    <ChevronRight
      aria-hidden="true"
      className={cn(
        "size-4 shrink-0 text-muted-foreground transition-transform duration-[180ms] ease-[var(--ease-out-ui)] motion-reduce:transition-none",
        open && "rotate-90",
        className,
      )}
    />
  );
}

/**
 * Home as an org chart: company > segments > projects. The signed-in
 * person's own segments are lightly highlighted and the rest are softened.
 * Enterprise members see every segment at normal strength. Everything folds.
 */
export function OrgChart({
  firmName,
  overview,
  today,
  todos,
}: {
  firmName: string;
  overview: Overview;
  today: string;
  todos: Map<string, Todo[]>;
}) {
  const [orgOpen, setOrgOpen] = useState(true);
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [openProject, setOpenProject] = useState<string | null>(null);

  const enterprise = overview.role === "owner" || overview.role === "admin";
  const mine = new Set<string>(overview.mySegmentIds);
  const groups = [
    ...overview.segments.map((segment) => ({
      id: segment._id as string,
      name: segment.name,
      projects: overview.projects.filter((p) => p.segmentId === segment._id),
    })),
    {
      id: "none",
      name: "Other projects",
      projects: overview.projects.filter(
        (p) =>
          !p.segmentId || !overview.segments.some((s) => s._id === p.segmentId),
      ),
    },
  ].filter((group) => group.id !== "none" || group.projects.length > 0);

  const counts = new Map<Health, number>();
  for (const project of overview.projects)
    counts.set(project.health, (counts.get(project.health) ?? 0) + 1);
  const cols = Math.min(groups.length, 3);

  return (
    <section aria-label="Organisation chart" className="mt-8 flex flex-col">
      <button
        aria-expanded={orgOpen}
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 text-left shadow-[var(--shadow-1)] transition-colors hover:bg-secondary/60 sm:px-5"
        onClick={() => setOrgOpen(!orgOpen)}
        type="button"
      >
        <span className="flex min-w-0 items-center gap-3">
          <Chevron open={orgOpen} />
          <span className="grid size-[34px] shrink-0 place-items-center rounded-[9px] bg-accent text-[13px] font-semibold text-accent-foreground">
            {initials(firmName)}
          </span>
          <span className="truncate text-lg font-semibold tracking-[-0.01em]">
            {firmName}
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          {ORDER.filter((key) => counts.get(key)).map((key) => (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                HEALTH[key].pill,
              )}
              key={key}
            >
              <span className="size-1.5 rounded-full bg-current" />
              {HEALTH[key].label}
              <span className="readout">{counts.get(key)}</span>
            </span>
          ))}
        </span>
      </button>

      {orgOpen ? (
        <>
          <OrgWires cols={cols} />
          <div
            className={cn(
              "mt-4 grid grid-cols-1 items-start gap-5 md:mt-0",
              cols === 2 && "md:grid-cols-2",
              cols >= 3 && "md:grid-cols-2 xl:grid-cols-3",
            )}
          >
            {groups.map((group) => {
              const own = mine.has(group.id);
              const soft = !enterprise && mine.size > 0 && !own;
              const open = opened[group.id] ?? group.projects.length > 0;
              const waiting = group.projects.reduce(
                (sum, p) => sum + (todos.get(p._id)?.length ?? 0),
                0,
              );
              return (
                <div
                  className={cn(
                    "flex flex-col gap-2 rounded-2xl border p-2.5 transition-[opacity,filter] duration-[180ms] ease-[var(--ease-out-ui)] motion-reduce:transition-none",
                    own
                      ? "border-primary/30 bg-primary/[0.05]"
                      : "border-transparent",
                    soft &&
                      "opacity-[.64] saturate-[.45] focus-within:opacity-100 focus-within:saturate-100 hover:opacity-90 hover:saturate-[.8]",
                  )}
                  key={group.id}
                >
                  <button
                    aria-expanded={open}
                    className="flex min-h-12 items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-3 text-left transition-colors hover:bg-secondary/60"
                    onClick={() => setOpened({ ...opened, [group.id]: !open })}
                    type="button"
                  >
                    <Chevron className="size-3.5" open={open} />
                    <span className="flex-1 text-[15px] font-semibold tracking-[-0.01em]">
                      {group.name}
                    </span>
                    {own ? (
                      <span className="rounded-full bg-primary/12 px-2 py-px text-xs font-medium whitespace-nowrap text-primary">
                        You
                      </span>
                    ) : null}
                    <span className="readout text-xs text-muted-foreground">
                      {group.projects.length}
                    </span>
                    {!open && waiting > 0 ? (
                      <span
                        aria-label={`${waiting} waiting on you`}
                        className="readout h-5 min-w-5 rounded-full bg-primary px-1.5 text-center text-[11px] leading-5 text-white"
                      >
                        {waiting}
                      </span>
                    ) : null}
                  </button>
                  {open ? (
                    group.projects.length === 0 ? (
                      <p className="px-3.5 py-2 text-[13px] text-muted-foreground">
                        No projects you can open here.
                      </p>
                    ) : (
                      group.projects.map((project) => (
                        <ProjectCard
                          key={project._id}
                          onToggle={() =>
                            setOpenProject(
                              openProject === project._id ? null : project._id,
                            )
                          }
                          open={openProject === project._id}
                          project={project}
                          today={today}
                          todos={todos.get(project._id) ?? []}
                        />
                      ))
                    )
                  ) : null}
                </div>
              );
            })}
          </div>
        </>
      ) : null}
      <p className="mt-6 text-xs text-muted-foreground">
        Click the company, a segment or a project to open or close it. Blue
        bubbles count items waiting on you.
      </p>
    </section>
  );
}

/** Decorative connector from the company bar to each segment column. */
function OrgWires({ cols }: { cols: number }) {
  if (cols < 2) return null;
  const edge = 100 / (cols * 2);
  const centers = Array.from(
    { length: cols },
    (_, i) => edge + (i * 100) / cols,
  );
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative hidden h-8 md:block",
        cols >= 3 && "md:hidden xl:block",
      )}
    >
      <div className="absolute top-0 left-1/2 h-4 border-l border-primary/35" />
      <div
        className="absolute top-4 border-t border-primary/35"
        style={{ left: `${edge}%`, right: `${edge}%` }}
      />
      {centers.map((x) => (
        <div
          className="absolute top-4 h-4 border-l border-primary/35"
          key={x}
          style={{ left: `${x}%` }}
        />
      ))}
    </div>
  );
}

function ProjectCard({
  project,
  todos,
  open,
  onToggle,
  today,
}: {
  project: Project;
  todos: Todo[];
  open: boolean;
  onToggle: () => void;
  today: string;
}) {
  const health = HEALTH[project.health];
  const next = project.nextMilestone;
  const days = next ? daysFrom(today, next.date) : undefined;
  return (
    <div className="relative pt-1">
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <button
          aria-expanded={open}
          className="flex min-h-[46px] w-full items-center gap-2.5 py-3 pr-9 pl-3.5 text-left transition-colors hover:bg-secondary/60"
          onClick={onToggle}
          type="button"
        >
          <span
            aria-label={health.label}
            className={cn("size-[9px] shrink-0 rounded-full", health.dot)}
            role="img"
          />
          <span className="text-sm leading-[18px] font-medium">
            {project.name}
          </span>
        </button>
        {open ? (
          <div className="flex animate-[org-reveal_200ms_var(--ease-out-ui)] flex-col gap-2 pr-3.5 pb-3.5 pl-[33px] motion-reduce:animate-none">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-medium",
                  health.pill,
                )}
              >
                {health.label}
              </span>
              <span className="readout text-xs text-muted-foreground">
                {[
                  project.number,
                  project.baselineLabel
                    ? `${project.baselineLabel} baseline`
                    : null,
                  project.canEdit ? null : "View only",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </div>
            {next ? (
              <div className="flex items-baseline justify-between gap-2.5">
                <span className="min-w-0 text-[13px] text-muted-foreground">
                  Next: <span className="text-foreground">{next.title}</span>
                </span>
                <span
                  className={cn(
                    "readout text-xs whitespace-nowrap",
                    days !== undefined && days < 0
                      ? "text-destructive"
                      : "text-secondary-foreground",
                  )}
                >
                  {formatDay(next.date)} ·{" "}
                  {days === undefined
                    ? ""
                    : days < 0
                      ? `${-days}d late`
                      : days === 0
                        ? "today"
                        : `${days}d`}
                </span>
              </div>
            ) : (
              <span className="text-[13px] text-muted-foreground">
                No upcoming milestones.
              </span>
            )}
            {todos.length ? (
              <div className="flex flex-col gap-1.5 rounded-[10px] bg-primary/10 px-3 py-2.5">
                <span className="text-xs font-semibold text-primary">
                  Waiting on you
                </span>
                <ul className="flex flex-col gap-1">
                  {todos.slice(0, 5).map((todo) => (
                    <li key={todo.key}>
                      <Link
                        className="flex gap-2 text-[13px] text-foreground hover:text-primary hover:underline"
                        href={todo.href}
                      >
                        <span
                          aria-hidden="true"
                          className="mt-1.5 size-1.5 shrink-0 rounded-[2px] border border-primary"
                        />
                        {todo.text}
                      </Link>
                    </li>
                  ))}
                  {todos.length > 5 ? (
                    <li className="text-xs text-muted-foreground">
                      And {todos.length - 5} more
                    </li>
                  ) : null}
                </ul>
              </div>
            ) : null}
            <Link
              className="self-start text-[13px] font-medium text-primary hover:underline"
              href={`/projects/${project._id}`}
            >
              Open project
            </Link>
          </div>
        ) : null}
      </div>
      {todos.length ? (
        <button
          aria-label={`${todos.length} item${todos.length === 1 ? "" : "s"} waiting on you in ${project.name}`}
          className="readout absolute -top-1 -right-1.5 h-[22px] min-w-[22px] rounded-full border-2 border-background bg-primary px-1.5 text-[11px] leading-[18px] font-semibold text-white shadow-[0_0_0_1px_rgba(122,160,255,0.35),0_6px_20px_rgba(61,107,240,0.35)] transition-colors hover:bg-primary/90"
          onClick={onToggle}
          type="button"
        >
          {todos.length}
        </button>
      ) : null}
    </div>
  );
}
