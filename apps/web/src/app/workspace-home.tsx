"use client";

import { useQuery } from "convex/react";
import {
  ArrowRight,
  Check,
  ClipboardList,
  FolderKanban,
  MapPin,
  Search,
  SlidersHorizontal,
  ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { PageHeading, WorkspaceShell } from "@/components/workspace-shell";
import { MetricCard } from "./home-dashboard";

const filters = ["All projects", "Equipment list needed"] as const;

const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** The signed-in home: the refined dashboard, driven by real project data. */
export function WorkspaceHome({
  firmId,
  firmName,
}: {
  firmId: Id<"firms">;
  firmName: string;
}) {
  const projects = useQuery(api.preparation.listProjects, { firmId });
  const [query, setQuery] = useState("");
  const [filter, setFilter] =
    useState<(typeof filters)[number]>("All projects");

  const rows = useMemo(
    () =>
      (projects ?? [])
        .map((project) => {
          const visits = [...project.visits].sort(
            (a, b) => b.createdAt - a.createdAt,
          );
          return {
            ...project,
            latestVisit: visits[0],
            awaiting: visits.filter(
              (visit) => visit.equipmentListState === "awaiting_import",
            ).length,
          };
        })
        .sort((a, b) => b.createdAt - a.createdAt),
    [projects],
  );

  const visibleRows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return rows.filter(
      (row) =>
        (filter === "All projects" || row.awaiting > 0) &&
        (normalized.length === 0 ||
          `${row.name} ${row.siteName}`.toLowerCase().includes(normalized)),
    );
  }, [filter, query, rows]);

  const visits = rows.flatMap((row) =>
    row.visits.map((visit) => ({ ...visit, projectName: row.name })),
  );
  const awaiting = visits.filter(
    (visit) => visit.equipmentListState === "awaiting_import",
  );
  const imported = visits.length - awaiting.length;
  const nextVisit = [...awaiting].sort((a, b) => a.createdAt - b.createdAt)[0];

  return (
    <WorkspaceShell active="home" crumbs={[{ label: "Home" }]}>
      <PageHeading
        description="Your firm’s projects, their equipment registers, and supporting site visits."
        eyebrow={firmName}
        title="Home"
      />

      {projects === undefined ? (
        <p
          className="mt-8 text-sm text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          Loading your projects…
        </p>
      ) : (
        <>
          <section
            aria-label="Workspace summary"
            className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4 xl:gap-4"
          >
            <MetricCard
              icon={FolderKanban}
              label="Projects"
              note="Projects you can open"
              value={pad(rows.length)}
            />
            <MetricCard
              icon={MapPin}
              label="Site visits"
              note="Supporting visits across these projects"
              value={pad(visits.length)}
            />
            <MetricCard
              icon={ClipboardList}
              label="Equipment lists needed"
              note="Visits still waiting for an equipment list"
              tone="amber"
              value={pad(awaiting.length)}
            />
            <MetricCard
              icon={Check}
              label="Equipment lists added"
              note="Visits with an imported equipment list"
              tone="green"
              value={pad(imported)}
            />
          </section>

          <section className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.75fr)]">
            <article className="card-float rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)] sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold tracking-[-0.02em]">
                    Visit preparation
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Equipment lists added versus still needed
                  </p>
                </div>
                <span className="rounded-full border border-border bg-secondary px-2.5 py-1 text-[10px] font-medium text-secondary-foreground">
                  {visits.length} {visits.length === 1 ? "visit" : "visits"}
                </span>
              </div>
              {visits.length === 0 ? (
                <p className="mt-6 text-xs text-muted-foreground">
                  No site visits yet. Visits are optional; add one from a
                  project when you need a field survey.
                </p>
              ) : (
                <>
                  <div
                    aria-label={`${imported} of ${visits.length} visits have an equipment list`}
                    className="mt-6 flex h-3 overflow-hidden rounded-full bg-secondary"
                    role="img"
                  >
                    <span
                      className="h-full bg-primary"
                      style={{ width: `${(imported / visits.length) * 100}%` }}
                    />
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 sm:max-w-md">
                    <Legend
                      className="bg-primary"
                      count={imported}
                      label="Equipment list added"
                    />
                    <Legend
                      className="bg-secondary ring-1 ring-border"
                      count={awaiting.length}
                      label="Equipment list needed"
                    />
                  </div>
                </>
              )}
            </article>

            <article className="card-float rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)] sm:p-6">
              <h2 className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                Next step
              </h2>
              {rows.length === 0 ? (
                <NextStep
                  detail="Start a project to build its equipment register."
                  href="/projects"
                  label="Create your first project"
                />
              ) : nextVisit ? (
                <NextStep
                  detail={`${nextVisit.projectName} · equipment list needed`}
                  href={`/visits/${nextVisit._id}/prepare`}
                  label={nextVisit.title}
                />
              ) : (
                <NextStep
                  detail="Every visit has an equipment list. Open a project to review its register."
                  href={`/projects/${rows[0]._id}`}
                  label={rows[0].name}
                />
              )}
            </article>
          </section>

          <section
            className="card-float mt-8 overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]"
            id="projects"
          >
            <div className="flex flex-col gap-4 border-b border-border/70 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[15px] font-semibold tracking-[-0.025em]">
                    Projects
                  </h2>
                  <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    {visibleRows.length}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Open a project to see its equipment and specifications
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="relative block sm:w-[230px]">
                  <span className="sr-only">Search projects or sites</span>
                  <Search
                    aria-hidden="true"
                    className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                  />
                  <input
                    className="h-9 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-xs outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20"
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search projects…"
                    type="search"
                    value={query}
                  />
                </label>
                <label className="relative flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground">
                  <SlidersHorizontal
                    aria-hidden="true"
                    className="size-3.5 text-muted-foreground"
                  />
                  <select
                    aria-label="Filter projects"
                    className="max-w-[190px] appearance-none bg-transparent pr-4 outline-none"
                    onChange={(event) =>
                      setFilter(event.target.value as (typeof filters)[number])
                    }
                    value={filter}
                  >
                    {filters.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2 size-3.5 text-muted-foreground"
                  />
                </label>
              </div>
            </div>

            {rows.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-medium">No projects yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Projects you create or are assigned to will appear here.
                </p>
                <Link
                  className="mt-4 inline-flex rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition hover:brightness-110"
                  href="/projects"
                >
                  Create a project
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left">
                  <thead>
                    <tr className="bg-background/70 text-[10px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                      <th className="px-6 py-3.5">Project / site</th>
                      <th className="px-5 py-3.5">Site visits</th>
                      <th className="px-5 py-3.5">Latest visit</th>
                      <th className="px-5 py-3.5">Created</th>
                      <th className="px-5 py-3.5">
                        <span className="sr-only">Open</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {visibleRows.map((row) => (
                      <tr
                        className="transition-colors hover:bg-secondary/60"
                        key={row._id}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border/80 bg-background text-primary">
                              <FolderKanban
                                aria-hidden="true"
                                className="size-4"
                                strokeWidth={1.7}
                              />
                            </span>
                            <span className="min-w-0">
                              <Link
                                className="block truncate text-[12px] font-semibold tracking-[-0.01em] hover:text-primary"
                                href={`/projects/${row._id}`}
                              >
                                {row.name}
                              </Link>
                              <span className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                                <MapPin aria-hidden="true" className="size-3" />
                                {row.siteName}
                              </span>
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-[11px] tabular-nums">
                          {row.visits.length}
                        </td>
                        <td className="px-5 py-4">
                          {row.latestVisit ? (
                            <span className="flex flex-col gap-1">
                              <span className="text-[11px] font-medium">
                                {row.latestVisit.title}
                              </span>
                              <ListState
                                imported={
                                  row.latestVisit.equipmentListState ===
                                  "imported"
                                }
                              />
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">
                              No visits
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-[10px] text-muted-foreground">
                          {dateFormat.format(row.createdAt)}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                            href={`/projects/${row._id}`}
                          >
                            Equipment register
                            <ArrowRight aria-hidden="true" className="size-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {visibleRows.length === 0 ? (
                      <tr>
                        <td
                          className="px-6 py-12 text-center text-xs text-muted-foreground"
                          colSpan={5}
                        >
                          No matching projects.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </WorkspaceShell>
  );
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function Legend({
  className,
  count,
  label,
}: {
  className: string;
  count: number;
  label: string;
}) {
  return (
    <span className="flex items-center gap-2">
      <span className={`size-2 rounded-full ${className}`} />
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <span className="ml-auto text-[11px] font-semibold tabular-nums">
        {pad(count)}
      </span>
    </span>
  );
}

function ListState({ imported }: { imported: boolean }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${
        imported
          ? "bg-accent text-accent-foreground ring-primary/20"
          : "bg-secondary text-muted-foreground ring-border"
      }`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${imported ? "bg-primary" : "bg-muted-foreground/60"}`}
      />
      {imported ? "Equipment list added" : "Equipment list needed"}
    </span>
  );
}

function NextStep({
  detail,
  href,
  label,
}: {
  detail: string;
  href: string;
  label: string;
}) {
  return (
    <Link className="group mt-4 block" href={href}>
      <p className="flex items-center gap-2 text-sm font-semibold text-foreground group-hover:text-primary">
        {label}
        <ArrowRight aria-hidden="true" className="size-3.5" />
      </p>
      <p className="mt-1 text-[11px] text-muted-foreground">{detail}</p>
    </Link>
  );
}
