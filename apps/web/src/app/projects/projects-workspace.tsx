"use client";

import { useMutation, useQuery } from "convex/react";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { ArrowRight, FolderKanban, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  NoWorkspace,
  PageHeading,
  SignedInOnly,
  WorkspaceShell,
} from "@/components/workspace-shell";

export function ProjectsWorkspace() {
  return (
    <SignedInOnly>
      <ProjectsContent />
    </SignedInOnly>
  );
}

function ProjectsContent() {
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const projects = useQuery(
    api.preparation.listProjects,
    workspace ? { firmId: workspace.firmId } : "skip",
  );
  const createProject = useMutation(api.preparation.createProject);
  const createVisit = useMutation(api.preparation.createVisit);
  const [projectName, setProjectName] = useState("");
  const [siteName, setSiteName] = useState("");
  const [visitTitle, setVisitTitle] = useState("");
  const [creatingFor, setCreatingFor] = useState<Id<"projects"> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace) return;
    setSaving(true);
    setError(null);
    try {
      await createProject({
        firmId: workspace.firmId,
        name: projectName,
        siteName,
      });
      setProjectName("");
      setSiteName("");
    } catch {
      setError(
        "We couldn’t save this project. Check the details and try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleVisit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace || !creatingFor) return;
    setSaving(true);
    setError(null);
    try {
      await createVisit({
        firmId: workspace.firmId,
        projectId: creatingFor,
        title: visitTitle,
      });
      setCreatingFor(null);
      setVisitTitle("");
    } catch {
      setError("We couldn’t create that visit. Check the title and try again.");
    } finally {
      setSaving(false);
    }
  }

  if (workspace === null) return <NoWorkspace />;

  return (
    <WorkspaceShell active="projects" crumbs={[{ label: "Projects" }]}>
      <div className="max-w-5xl">
        <PageHeading
          description="Keep project equipment and design information in one place. Site visits remain available as a supporting workflow."
          eyebrow={workspace?.name ?? "Your firm"}
          title="Projects"
        />
        {!workspace ? (
          <p className="mt-8 text-sm text-muted-foreground" role="status">
            Loading your firm workspace…
          </p>
        ) : (
          <>
            <form
              className="mt-8 grid gap-4 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)] sm:grid-cols-2 sm:p-6"
              onSubmit={handleProject}
            >
              <div className="sm:col-span-2">
                <h2 className="text-lg font-semibold">
                  Start an engineering project
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Create the project workspace first. You can add equipment and
                  start site visits independently.
                </p>
              </div>
              <label className="space-y-2 text-sm font-medium">
                Project name
                <input
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 font-normal"
                  maxLength={120}
                  onChange={(e) => setProjectName(e.target.value)}
                  required
                  value={projectName}
                />
              </label>
              <label className="space-y-2 text-sm font-medium">
                Site name
                <input
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 font-normal"
                  maxLength={160}
                  onChange={(e) => setSiteName(e.target.value)}
                  required
                  value={siteName}
                />
              </label>
              {error ? (
                <p
                  className="text-sm text-destructive sm:col-span-2"
                  role="alert"
                >
                  {error}
                </p>
              ) : null}
              <div className="sm:col-span-2">
                <Button disabled={saving} type="submit">
                  {saving ? "Saving…" : "Create project"}
                </Button>
              </div>
            </form>
            <section className="mt-10">
              <h2 className="text-[15px] font-semibold tracking-[-0.025em]">
                Your projects
              </h2>
              {projects === undefined ? (
                <p className="mt-4 text-sm text-muted-foreground" role="status">
                  Loading projects…
                </p>
              ) : projects.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
                  No projects yet. Start with the form above.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {projects.map((project) => (
                    <article
                      className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)] sm:p-6"
                      key={project._id}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border/80 bg-background text-primary">
                            <FolderKanban
                              aria-hidden="true"
                              className="size-4"
                              strokeWidth={1.7}
                            />
                          </span>
                          <span className="min-w-0">
                            <h3 className="truncate text-sm font-semibold">
                              {project.name}
                            </h3>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                              <MapPin aria-hidden="true" className="size-3" />
                              {project.siteName}
                            </p>
                          </span>
                        </div>
                        <Link
                          className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition hover:brightness-110"
                          href={`/projects/${project._id}`}
                        >
                          Open equipment register
                          <ArrowRight aria-hidden="true" className="size-3.5" />
                        </Link>
                      </div>
                      <h4 className="mt-5 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        Site visits
                      </h4>
                      {project.visits.length === 0 ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                          No site visits yet.
                        </p>
                      ) : null}
                      <ul className="mt-2 space-y-2">
                        {project.visits.map((visit) => (
                          <li key={visit._id}>
                            <Link
                              className="text-sm text-primary underline"
                              href={`/visits/${visit._id}/prepare`}
                            >
                              {visit.title} ·{" "}
                              {visit.equipmentListState === "imported"
                                ? "Equipment list added"
                                : "Equipment list needed"}
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <form
                        className="mt-4 flex flex-wrap gap-2"
                        onSubmit={handleVisit}
                      >
                        <input
                          aria-label={`New visit title for ${project.name}`}
                          className="h-10 min-w-52 flex-1 rounded-lg border border-input bg-background px-3 text-sm"
                          maxLength={120}
                          onChange={(e) => {
                            setCreatingFor(project._id);
                            setVisitTitle(e.target.value);
                          }}
                          placeholder="New visit title"
                          required
                          value={creatingFor === project._id ? visitTitle : ""}
                        />
                        <Button
                          disabled={saving}
                          type="submit"
                          variant="outline"
                        >
                          Add visit
                        </Button>
                      </form>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}
