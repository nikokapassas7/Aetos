"use client";

import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { UserButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

export function ProjectsWorkspace() {
  return (
    <>
      <AuthLoading>
        <main className="min-h-screen px-5 py-10">
          <p role="status">Connecting your account…</p>
        </main>
      </AuthLoading>
      <Unauthenticated>
        <main className="min-h-screen px-5 py-10">
          <h1 className="text-2xl font-semibold">Sign in to continue</h1>
          <Link
            className="mt-4 inline-block text-primary underline"
            href="/sign-in"
          >
            Sign in
          </Link>
        </main>
      </Unauthenticated>
      <Authenticated>
        <ProjectsContent />
      </Authenticated>
    </>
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

  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between border-b border-border pb-5">
          <div>
            <Link className="text-sm font-semibold text-primary" href="/">
              Aetos Flow
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">
              Site visit preparation
            </p>
          </div>
          <div className="flex items-center gap-4">
            {workspace?.role === "owner" || workspace?.role === "admin" ? (
              <Link
                className="text-sm text-primary underline"
                href="/firm/members"
              >
                Team access
              </Link>
            ) : null}
            <UserButton />
          </div>
        </header>
        <section className="mt-10">
          <p className="text-sm font-medium text-muted-foreground">
            {workspace?.name ?? "Your firm"}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Projects and visits
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Keep project equipment and design information in one place. Site
            visits remain available as a supporting workflow.
          </p>
        </section>
        {!workspace ? (
          <p className="mt-8" role="status">
            Loading your firm workspace…
          </p>
        ) : (
          <>
            <form
              className="mt-8 grid gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-2"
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
              <h2 className="text-xl font-semibold">Your projects</h2>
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
                      className="rounded-xl border border-border bg-card p-5"
                      key={project._id}
                    >
                      <Link
                        className="text-sm font-semibold text-primary underline"
                        href={`/projects/${project._id}`}
                      >
                        {project.name} · Open equipment register
                      </Link>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {project.siteName}
                      </p>
                      <ul className="mt-4 space-y-2">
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
    </main>
  );
}
