"use client";

import { useMutation, useQuery } from "convex/react";
import { Plus, Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState, type FormEvent } from "react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Modal, inputClass } from "@/components/ui/modal";
import { EmptyState, Panel, localToday } from "@/components/ui/panel";
import {
  NoWorkspace,
  PageHeading,
  SignedInOnly,
  WorkspaceShell,
} from "@/components/workspace-shell";
import { ProjectRow } from "./project-row";

export function ProjectsWorkspace() {
  return (
    <SignedInOnly>
      <Suspense>
        <ProjectsContent />
      </Suspense>
    </SignedInOnly>
  );
}

const filters = [
  { key: "active", label: "Active" },
  { key: "all", label: "All" },
] as const;

function ProjectsContent() {
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const today = localToday();
  const overview = useQuery(
    api.workspace.overview,
    workspace ? { firmId: workspace.firmId, today } : "skip",
  );
  const params = useSearchParams();
  const router = useRouter();
  const [creating, setCreating] = useState(params.get("new") === "1");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"active" | "all">("active");
  const [segment, setSegment] = useState("");

  const projects = overview?.projects;
  const visible = useMemo(() => {
    const text = query.trim().toLowerCase();
    return (projects ?? []).filter(
      (project) =>
        (filter === "all" || project.status === "active") &&
        (!segment || (project.segmentId ?? "none") === segment) &&
        (!text ||
          `${project.name} ${project.siteName} ${project.number ?? ""}`
            .toLowerCase()
            .includes(text)),
    );
  }, [filter, projects, query, segment]);
  const segmentOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const project of projects ?? [])
      if (project.segmentId && project.segment)
        seen.set(project.segmentId, project.segment);
    return [...seen].sort((a, b) => a[1].localeCompare(b[1]));
  }, [projects]);

  if (workspace === null) return <NoWorkspace />;
  // Engineers / Designers do not start projects (decision 2026-11-11).
  const canCreate = Boolean(workspace) && workspace?.role !== "engineer";

  return (
    <WorkspaceShell active="projects" crumbs={[{ label: "Projects" }]}>
      <PageHeading
        actions={
          canCreate ? (
            <Button className="h-10 px-4" onClick={() => setCreating(true)}>
              <Plus aria-hidden="true" />
              New project
            </Button>
          ) : null
        }
        description="Each project holds its equipment record, deliverables, change review and site visits."
        eyebrow={workspace?.name ?? "Your firm"}
        title="Projects"
      />
      {!workspace || projects === undefined ? (
        <p className="mt-8 text-sm text-muted-foreground" role="status">
          Loading projects…
        </p>
      ) : projects.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            action={
              canCreate ? (
                <Button className="h-10 px-4" onClick={() => setCreating(true)}>
                  <Plus aria-hidden="true" />
                  Create your first project
                </Button>
              ) : undefined
            }
            title="No projects yet"
          >
            Projects in your segment, and projects you are on, appear here.
          </EmptyState>
        </div>
      ) : (
        <Panel
          className="mt-8"
          bodyClassName="p-0 sm:p-0"
          title={
            <span className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="relative block sm:w-72">
                <span className="sr-only">Search projects</span>
                <Search
                  aria-hidden="true"
                  className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  className="h-9 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm font-normal outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by name, site or number"
                  type="search"
                  value={query}
                />
              </label>
              <span
                aria-label="Show"
                className="inline-flex rounded-lg border border-border bg-background p-0.5"
                role="group"
              >
                {filters.map((option) => (
                  <button
                    aria-pressed={filter === option.key}
                    className={`h-8 rounded-md px-3 text-[13px] font-medium ${filter === option.key ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                    key={option.key}
                    onClick={() => setFilter(option.key)}
                    type="button"
                  >
                    {option.label}
                  </button>
                ))}
              </span>
              {segmentOptions.length ? (
                <select
                  aria-label="Segment"
                  className="h-9 rounded-lg border border-input bg-background px-2 text-[13px] font-normal"
                  onChange={(event) => setSegment(event.target.value)}
                  value={segment}
                >
                  <option value="">All segments</option>
                  {segmentOptions.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                  <option value="none">No segment</option>
                </select>
              ) : null}
            </span>
          }
        >
          {visible.length === 0 ? (
            <p className="px-6 py-8 text-sm text-muted-foreground">
              No projects match. Try another search or show all projects.
            </p>
          ) : (
            <ul className="divide-y divide-border/70">
              {visible.map((project) => (
                <li key={project._id}>
                  <ProjectRow project={project} today={today} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
      {workspace && canCreate ? (
        <NewProjectDialog
          enterprise={workspace.role === "owner" || workspace.role === "admin"}
          firmId={workspace.firmId}
          mySegments={workspace.segmentIds}
          onClose={() => setCreating(false)}
          onCreated={(projectId) => router.push(`/projects/${projectId}`)}
          open={creating}
        />
      ) : null}
    </WorkspaceShell>
  );
}

function NewProjectDialog({
  firmId,
  enterprise,
  mySegments,
  open,
  onClose,
  onCreated,
}: {
  firmId: Id<"firms">;
  enterprise: boolean;
  mySegments: Id<"segments">[];
  open: boolean;
  onClose: () => void;
  onCreated: (projectId: Id<"projects">) => void;
}) {
  const createProject = useMutation(api.preparation.createProject);
  const segmentData = useQuery(api.segments.list, open ? { firmId } : "skip");
  const segments = (segmentData?.segments ?? []).filter(
    (segment) =>
      !segment.archived && (enterprise || mySegments.includes(segment._id)),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    setSaving(true);
    setError(null);
    try {
      const { projectId } = await createProject({
        firmId,
        name: text("name"),
        siteName: text("site"),
        number: text("number") || undefined,
        description: text("description") || undefined,
        segmentId: (text("segment") || undefined) as Id<"segments"> | undefined,
      });
      onClose();
      onCreated(projectId);
    } catch {
      setError(
        "We couldn’t create this project. Check the details and try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      description="You can add equipment, deliverables and key dates next."
      onClose={onClose}
      open={open}
      title="New project"
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
        <label className="text-sm font-medium sm:col-span-2">
          Project name
          <input
            autoFocus
            className={inputClass}
            maxLength={120}
            name="name"
            placeholder="e.g. DC-2 Data Centre Fit-out"
            required
          />
        </label>
        <label className="text-sm font-medium">
          Site
          <input
            className={inputClass}
            maxLength={160}
            name="site"
            placeholder="Address or site name"
            required
          />
        </label>
        <label className="text-sm font-medium">
          Project number{" "}
          <span className="text-muted-foreground">(optional)</span>
          <input className={inputClass} maxLength={40} name="number" />
        </label>
        {segments.length ? (
          <label className="text-sm font-medium sm:col-span-2">
            Segment
            <select
              className={inputClass}
              defaultValue={segments.length === 1 ? segments[0]._id : ""}
              name="segment"
              required={!enterprise}
            >
              {enterprise ? <option value="">None yet</option> : null}
              {segments.map((segment) => (
                <option key={segment._id} value={segment._id}>
                  {segment.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="text-sm font-medium sm:col-span-2">
          Brief description{" "}
          <span className="text-muted-foreground">(optional)</span>
          <textarea
            className={`${inputClass} h-auto py-2`}
            maxLength={500}
            name="description"
            rows={2}
          />
        </label>
        {error ? (
          <p className="text-sm text-destructive sm:col-span-2" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button
            onClick={onClose}
            type="button"
            variant="outline"
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            className="h-10 px-4"
            disabled={saving}
            pending={saving}
            type="submit"
          >
            {saving ? "Creating…" : "Create project"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
