"use client";

import { useMutation, useQuery } from "convex/react";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { api } from "../../../../../convex/_generated/api";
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
  const [projectName, setProjectName] = useState("");
  const [siteName, setSiteName] = useState("");
  const [projectNumber, setProjectNumber] = useState("");
  const [description, setDescription] = useState("");
  const [milestoneTypes, setMilestoneTypes] = useState("");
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
        number: projectNumber || undefined,
        description: description || undefined,
        customMilestoneTypes: milestoneTypes
          .split(/[\n,]/)
          .map((item) => item.trim())
          .filter(Boolean),
      });
      setProjectName("");
      setSiteName("");
      setProjectNumber("");
      setDescription("");
      setMilestoneTypes("");
    } catch {
      setError(
        "We couldn’t save this project. Check the details and try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (workspace === null) return <NoWorkspace />;

  return (
    <WorkspaceShell active="projects" crumbs={[{ label: "Projects" }]}>
      <div className="max-w-5xl">
        <PageHeading
          description="Each project holds its equipment record, design stages, change review and issued packages. Open a project to see where it stands."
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
                  Create the project workspace first. Then add equipment, set up
                  design stages, or arrange a site visit from the project.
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
              <label className="space-y-2 text-sm font-medium">
                Project number (optional)
                <input
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 font-normal"
                  maxLength={40}
                  onChange={(e) => setProjectNumber(e.target.value)}
                  value={projectNumber}
                />
              </label>
              <label className="space-y-2 text-sm font-medium">
                Extra milestone types (optional)
                <input
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 font-normal"
                  onChange={(e) => setMilestoneTypes(e.target.value)}
                  placeholder="Fire authority review, Utility sign-off"
                  value={milestoneTypes}
                />
              </label>
              <label className="space-y-2 text-sm font-medium sm:col-span-2">
                Brief description (optional)
                <textarea
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 font-normal"
                  maxLength={500}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  value={description}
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
                              {project.number ? `${project.number} · ` : ""}
                              {project.siteName}
                            </p>
                          </span>
                        </div>
                        <Link
                          className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition hover:brightness-110"
                          href={`/projects/${project._id}`}
                        >
                          Open project
                          <ArrowRight aria-hidden="true" className="size-3.5" />
                        </Link>
                      </div>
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
