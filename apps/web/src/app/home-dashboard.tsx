"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileText,
  FolderKanban,
  LayoutDashboard,
  MapPin,
  Search,
  SlidersHorizontal,
  UsersRound,
} from "lucide-react";
import { BackendStatus } from "./backend-status";
import { BrandLockup } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";

type VisitStatus =
  "Draft" | "In Progress" | "Processing" | "Ready for Review" | "Complete";
type PreviewRole = "owner" | "admin" | "engineer";
const previewRoleEvent = "aetos-preview-role-change";

function subscribePreviewRole(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(previewRoleEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(previewRoleEvent, onChange);
  };
}

function getPreviewRole(): PreviewRole {
  const savedRole = window.localStorage.getItem("aetos-preview-role");
  return savedRole === "owner" ||
    savedRole === "admin" ||
    savedRole === "engineer"
    ? savedRole
    : "owner";
}

function getServerPreviewRole(): PreviewRole {
  return "owner";
}

const previewRoleLabels: Record<PreviewRole, string> = {
  owner: "Owner",
  admin: "Administrator",
  engineer: "Engineer",
};

type Project = {
  id: string;
  name: string;
  site: string;
  code: string;
  status: VisitStatus;
  lead: string;
  initials: string;
  progress: number;
  progressLabel: string;
  updated: string;
};

const projects: Project[] = [
  {
    id: "briarwood",
    name: "Briarwood Tower",
    site: "Toronto, ON",
    code: "SV-1048",
    status: "In Progress",
    lead: "Mira Shah",
    initials: "MS",
    progress: 58,
    progressLabel: "31 of 54 assets captured",
    updated: "18 min ago",
  },
  {
    id: "bayline",
    name: "Bayline Offices",
    site: "Mississauga, ON",
    code: "SV-1045",
    status: "Ready for Review",
    lead: "Rafael Costa",
    initials: "RC",
    progress: 94,
    progressLabel: "42 assets · review ready",
    updated: "Today, 9:42 AM",
  },
  {
    id: "wexler",
    name: "Wexler Campus · North Plant",
    site: "Toronto, ON",
    code: "SV-1041",
    status: "Processing",
    lead: "Jordan Lee",
    initials: "JL",
    progress: 86,
    progressLabel: "36 of 42 assets processed",
    updated: "Today, 9:18 AM",
  },
  {
    id: "cedar",
    name: "Cedar Point Residences",
    site: "Oakville, ON",
    code: "SV-1038",
    status: "Draft",
    lead: "Avery Chen",
    initials: "AC",
    progress: 18,
    progressLabel: "Equipment list imported",
    updated: "Yesterday",
  },
  {
    id: "meridian",
    name: "Meridian Health Centre",
    site: "Hamilton, ON",
    code: "SV-1032",
    status: "Complete",
    lead: "Mira Shah",
    initials: "MS",
    progress: 100,
    progressLabel: "Deliverables prepared",
    updated: "Oct 2, 2026",
  },
];

const statusStyles: Record<VisitStatus, string> = {
  Draft: "bg-secondary text-muted-foreground ring-border",
  "In Progress": "bg-accent text-accent-foreground ring-primary/20",
  Processing: "bg-secondary text-secondary-foreground ring-border",
  "Ready for Review": "bg-secondary text-secondary-foreground ring-border",
  Complete:
    "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
};

const statusIndicatorStyles: Record<VisitStatus, string> = {
  Draft: "bg-[#7c87a1]",
  "In Progress": "bg-[#3d6bf0]",
  Processing: "bg-[#c3cfe8]",
  "Ready for Review": "bg-[#d4dbea]",
  Complete: "bg-emerald-600",
};

const visitStatuses = [
  "In Progress",
  "Processing",
  "Ready for Review",
  "Draft",
  "Complete",
] as const satisfies readonly VisitStatus[];

const filters = ["All projects", ...visitStatuses] as const;

function StatusPill({ status }: { status: VisitStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-[0.01em] ring-1 ring-inset ${statusStyles[status]}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${
          status === "In Progress" ? "bg-white" : statusIndicatorStyles[status]
        }`}
      />
      {status}
    </span>
  );
}

export function MetricCard({
  label,
  value,
  note,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string;
  note: string;
  icon: typeof FolderKanban;
  tone?: "default" | "amber" | "green";
}) {
  const iconTone =
    tone === "amber"
      ? "bg-secondary text-secondary-foreground"
      : tone === "green"
        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
        : "bg-secondary text-foreground";

  return (
    <article className="card-float rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-muted-foreground">
            {label}
          </p>
          <p className="mt-3 text-[2rem] leading-none font-semibold tracking-[-0.055em] text-foreground">
            {value}
          </p>
        </div>
        <span
          className={`grid size-10 place-items-center rounded-xl ${iconTone}`}
        >
          <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">{note}</p>
    </article>
  );
}

export function HomeDashboard() {
  const [query, setQuery] = useState("");
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const previewRole = useSyncExternalStore(
    subscribePreviewRole,
    getPreviewRole,
    getServerPreviewRole,
  );
  const [filter, setFilter] =
    useState<(typeof filters)[number]>("All projects");

  function changePreviewRole(role: PreviewRole) {
    window.localStorage.setItem("aetos-preview-role", role);
    window.dispatchEvent(new Event(previewRoleEvent));
  }

  const visibleProjects = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesStatus =
        filter === "All projects" || project.status === filter;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        [project.name, project.site, project.code, project.lead]
          .join(" ")
          .toLowerCase()
          .includes(normalizedQuery);
      return matchesStatus && matchesQuery;
    });
  }, [filter, query]);

  const activeCount = projects.filter(
    (project) => project.status !== "Complete",
  ).length;
  const underwayCount = projects.filter(
    (project) => project.status === "In Progress",
  ).length;
  const reviewCount = projects.filter(
    (project) => project.status === "Ready for Review",
  ).length;
  const completeCount = projects.filter(
    (project) => project.status === "Complete",
  ).length;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[248px] flex-col border-r border-border/80 bg-card lg:flex">
        <div className="flex h-[76px] items-center justify-center border-b border-border/70 px-6">
          <BrandLockup className="-translate-x-1" />
        </div>

        <div className="relative px-4 pt-5">
          <button
            aria-expanded={workspaceOpen}
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-background px-3 py-3 text-left transition hover:border-[#c3cfe8]/45 hover:bg-secondary"
            onClick={() => setWorkspaceOpen((open) => !open)}
            type="button"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
              NE
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-semibold">
                Northline Engineering
              </span>
              <span className="mt-0.5 block text-[10px] text-muted-foreground">
                Sample workspace
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className={`size-4 text-muted-foreground transition-transform ${workspaceOpen ? "rotate-180" : ""}`}
            />
          </button>
          {workspaceOpen && (
            <div className="absolute top-[calc(100%+8px)] right-4 left-4 z-30 rounded-xl border border-border bg-card p-3 shadow-[var(--shadow-1)]">
              <p className="text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                Current workspace
              </p>
              <button
                aria-current="true"
                className="mt-2 flex w-full items-center gap-2 rounded-lg bg-secondary px-2.5 py-2 text-left text-xs font-medium text-foreground"
                onClick={() => setWorkspaceOpen(false)}
                type="button"
              >
                <span className="size-1.5 rounded-full bg-[#c3cfe8]" />
                Northline Engineering
              </button>
              <p className="mt-2 px-1 text-[10px] text-muted-foreground">
                Only workspace in this preview
              </p>
            </div>
          )}
        </div>

        <nav aria-label="Main navigation" className="px-3 pt-7">
          <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Workspace
          </p>
          <a
            href="#overview"
            aria-current="page"
            className="flex h-10 items-center gap-3 rounded-lg bg-primary/[0.08] px-3 text-[13px] font-semibold text-primary"
          >
            <LayoutDashboard
              aria-hidden="true"
              className="size-[17px]"
              strokeWidth={1.9}
            />
            Home
          </a>
          <a
            href="#projects"
            className="mt-1 flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <FolderKanban
              aria-hidden="true"
              className="size-[17px]"
              strokeWidth={1.9}
            />
            Projects
            <span className="ml-auto rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
              {projects.length}
            </span>
          </a>
          <a
            href="#visits"
            className="mt-1 flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <ClipboardCheck
              aria-hidden="true"
              className="size-[17px]"
              strokeWidth={1.9}
            />
            Site visits
          </a>
        </nav>

        <div className="mt-8 px-3">
          <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Manage
          </p>
          <div className="space-y-1 px-1 py-2 text-[12px] leading-5">
            {previewRole !== "engineer" && (
              <Link
                className="flex items-center gap-2 rounded-lg px-2 py-1 text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                href="/firm/members"
              >
                <UsersRound aria-hidden="true" className="size-3.5" /> Team
                access
              </Link>
            )}
            <button
              aria-disabled="true"
              className="flex w-full cursor-not-allowed items-center gap-2 rounded-lg px-2 py-1 text-left text-muted-foreground/55"
              disabled
              title="Reports and exports are not available in this preview."
              type="button"
            >
              <FileText aria-hidden="true" className="size-3.5" /> Reports &
              exports
            </button>
          </div>
        </div>

        <div className="mt-auto border-t border-border/70 p-4">
          <div className="mb-4 rounded-xl bg-secondary/75 px-3 py-3">
            <div className="text-[10px] font-medium text-muted-foreground">
              <BackendStatus />
            </div>
          </div>
          <div className="flex items-center gap-3 px-1">
            <span className="grid size-9 place-items-center rounded-full bg-accent text-[11px] font-semibold text-accent-foreground">
              AM
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold">
                Alex Morgan
              </span>
              <span className="block text-[10px] text-muted-foreground">
                {previewRoleLabels[previewRole]} preview
              </span>
            </span>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[248px]">
        <header className="relative flex h-[76px] items-center justify-between overflow-hidden border-b border-border/80 bg-card px-5 sm:px-8 lg:px-10">
          <div className="absolute inset-0 bg-[url('/brand/aurora-hero.jpg')] bg-cover bg-[position:85%_52%] opacity-80" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/55 to-background/10" />
          <div className="relative flex items-center gap-2 text-xs text-muted-foreground">
            <span className="grid size-9 place-items-center rounded-lg bg-card sm:hidden">
              <BrandLockup />
            </span>
            <span className="hidden sm:inline">Northline Engineering</span>
            <ChevronRight
              aria-hidden="true"
              className="hidden size-3.5 sm:inline"
            />
            <span className="hidden font-semibold text-foreground lg:inline">
              Home
            </span>
          </div>
          <div className="relative flex items-center gap-2 sm:gap-3">
            <label className="sr-only" htmlFor="preview-role">
              Development preview profile
            </label>
            <select
              className="h-9 rounded-lg border border-border bg-card/80 px-3 text-xs font-medium text-foreground shadow-sm outline-none transition hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50"
              id="preview-role"
              onChange={(event) =>
                changePreviewRole(event.target.value as PreviewRole)
              }
              title="Change the role shown in this development preview"
              value={previewRole}
            >
              <option value="owner">Preview: Owner</option>
              <option value="admin">Preview: Administrator</option>
              <option value="engineer">Preview: Engineer</option>
            </select>
            <ThemeToggle />
            <span className="grid size-8 place-items-center rounded-full bg-accent text-[10px] font-semibold text-accent-foreground sm:hidden">
              AM
            </span>
          </div>
        </header>

        <div className="border-b border-border/70 bg-secondary/60 px-5 py-2.5 text-center text-[11px] text-muted-foreground sm:px-8 lg:px-10">
          Sample data · Sign-in is not available in this preview.
        </div>

        <div
          id="overview"
          className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-11"
        >
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.04em] sm:text-[2.4rem]">
                Home
              </h1>
              <p className="mt-2 max-w-2xl text-[13px] leading-6 text-muted-foreground sm:text-sm">
                Your projects and latest visit statuses.
              </p>
            </div>
          </div>

          <section
            aria-label="Project summary"
            className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4 xl:gap-4"
          >
            <MetricCard
              label="Active projects"
              value={String(activeCount).padStart(2, "0")}
              note="Current team workload"
              icon={FolderKanban}
            />
            <MetricCard
              label="In the field"
              value={String(underwayCount).padStart(2, "0")}
              note="Visits in progress"
              icon={MapPin}
            />
            <MetricCard
              label="Ready for review"
              value={String(reviewCount).padStart(2, "0")}
              note="Awaiting engineer review"
              icon={ClipboardCheck}
              tone="amber"
            />
            <MetricCard
              label="Completed"
              value={String(completeCount).padStart(2, "0")}
              note="Completed visits"
              icon={Check}
              tone="green"
            />
          </section>

          <section className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.75fr)]">
            <article className="card-float rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)] sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold tracking-[-0.02em]">
                    Visit status
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Latest visit status by project
                  </p>
                </div>
                <span className="rounded-full border border-border bg-secondary px-2.5 py-1 text-[10px] font-medium text-secondary-foreground">
                  {projects.length} projects
                </span>
              </div>
              <div
                className="mt-6 flex h-3 overflow-hidden rounded-full bg-secondary"
                aria-label="Project stages distribution"
              >
                {projects.map((project) => (
                  <span
                    key={project.id}
                    className={`h-full flex-1 ${statusIndicatorStyles[project.status]}`}
                    title={`${project.name}: ${project.status}`}
                  />
                ))}
              </div>
              <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-5">
                {visitStatuses.map((status) => {
                  const count = projects.filter(
                    (project) => project.status === status,
                  ).length;
                  return (
                    <button
                      key={status}
                      className="group flex items-center gap-2 text-left"
                      onClick={() => {
                        setFilter(status);
                        document
                          .getElementById("projects")
                          ?.scrollIntoView({ behavior: "smooth" });
                      }}
                      type="button"
                    >
                      <span
                        className={`size-2 rounded-full ${statusIndicatorStyles[status]}`}
                      />
                      <span className="text-[10px] text-muted-foreground transition-colors group-hover:text-foreground">
                        {status}
                      </span>
                      <span className="ml-auto text-[11px] font-semibold tabular-nums">
                        {String(count).padStart(2, "0")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </article>

            <article
              id="visits"
              className="card-float relative overflow-hidden rounded-2xl border border-border bg-card p-5 text-foreground shadow-[var(--shadow-1)] sm:p-6"
            >
              <div className="relative">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                      Needs review
                    </h2>
                    <p className="mt-2 text-sm font-medium text-foreground">
                      Ready for engineer review
                    </p>
                  </div>
                  <span className="text-[2.75rem] leading-none font-semibold tracking-[-0.06em] text-foreground drop-shadow-[0_0_16px_rgba(88,123,224,0.25)]">
                    {String(reviewCount).padStart(2, "0")}
                  </span>
                </div>
                <div className="mt-5 border-t border-border pt-4">
                  <p className="text-xs font-semibold text-foreground">
                    Bayline Offices
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Rafael Costa · Mississauga
                  </p>
                </div>
              </div>
            </article>
          </section>

          <section
            id="projects"
            className="card-float mt-8 overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]"
          >
            <div className="flex flex-col gap-4 border-b border-border/70 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[15px] font-semibold tracking-[-0.025em]">
                    All projects
                  </h2>
                  <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    {visibleProjects.length}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Assigned lead and current visit status
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="relative block sm:w-[230px]">
                  <span className="sr-only">
                    Search projects, locations, or contributors
                  </span>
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
                  <span className="sr-only">Filter projects by stage</span>
                  <select
                    aria-label="Filter projects by stage"
                    className="max-w-[170px] appearance-none bg-transparent pr-4 outline-none"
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

            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] border-collapse text-left">
                <thead>
                  <tr className="bg-background/70 text-[10px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                    <th className="px-6 py-3.5">Project / site</th>
                    <th className="px-5 py-3.5">Latest visit</th>
                    <th className="px-5 py-3.5">Project lead</th>
                    <th className="px-5 py-3.5">Visit progress</th>
                    <th className="px-5 py-3.5">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {visibleProjects.map((project) => (
                    <tr
                      key={project.id}
                      className="transition-colors hover:bg-secondary/60"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border/80 bg-background text-primary">
                            <Building2Icon />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-[12px] font-semibold tracking-[-0.01em]">
                              {project.name}
                            </span>
                            <span className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                              <MapPin aria-hidden="true" className="size-3" />
                              {project.site}
                              <span className="px-0.5">·</span>
                              {project.code}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <StatusPill status={project.status} />
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2.5">
                          <span className="grid size-7 place-items-center rounded-full bg-secondary text-[9px] font-semibold text-foreground">
                            {project.initials}
                          </span>
                          <span className="text-[11px] font-medium">
                            {project.lead}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="w-[150px]">
                          <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                            <span className="truncate">
                              {project.progressLabel}
                            </span>
                            <span className="tabular-nums">
                              {project.progress}%
                            </span>
                          </div>
                          <div className="h-1 overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-primary/75"
                              style={{ width: `${project.progress}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-[10px] text-muted-foreground">
                        {project.updated}
                      </td>
                    </tr>
                  ))}
                  {visibleProjects.length === 0 && (
                    <tr>
                      <td
                        className="px-6 py-12 text-center text-xs text-muted-foreground"
                        colSpan={5}
                      >
                        No matching projects.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function Building2Icon() {
  return (
    <FolderKanban aria-hidden="true" className="size-4" strokeWidth={1.7} />
  );
}
