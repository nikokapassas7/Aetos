"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import {
  NoWorkspace,
  PageHeading,
  SignedInOnly,
  WorkspaceShell,
} from "@/components/workspace-shell";
import { ProjectTabs } from "./project-tabs";

export type ProjectScope = { firmId: Id<"firms">; projectId: Id<"projects"> };

export const inputClass =
  "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal";

// Signed-in shell for a project sub-page: loads the workspace and project,
// then renders the page body with the project scope.
export function ProjectPage({
  crumb,
  title,
  description,
  actions,
  header,
  children,
}: {
  crumb?: string;
  title?: string;
  description?: ReactNode | ((scope: ProjectScope) => ReactNode);
  actions?: ReactNode | ((scope: ProjectScope) => ReactNode);
  header?: (scope: ProjectScope) => ReactNode;
  children: (scope: ProjectScope) => ReactNode;
}) {
  return (
    <SignedInOnly>
      <ProjectPageContent
        actions={actions}
        header={header}
        crumb={crumb}
        description={description}
        title={title}
      >
        {children}
      </ProjectPageContent>
    </SignedInOnly>
  );
}

function ProjectPageContent({
  crumb,
  title,
  description,
  actions,
  header,
  children,
}: {
  crumb?: string;
  title?: string;
  description?: ReactNode | ((scope: ProjectScope) => ReactNode);
  actions?: ReactNode | ((scope: ProjectScope) => ReactNode);
  header?: (scope: ProjectScope) => ReactNode;
  children: (scope: ProjectScope) => ReactNode;
}) {
  const { projectId: rawProjectId } = useParams<{ projectId: string }>();
  const projectId = rawProjectId as Id<"projects">;
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const projects = useQuery(
    api.preparation.listProjects,
    workspace ? { firmId: workspace.firmId } : "skip",
  );
  const project = projects?.find((item) => item._id === projectId);
  if (workspace === null) return <NoWorkspace />;
  return (
    <WorkspaceShell
      active="projects"
      crumbs={[
        { label: "Projects", href: "/projects" },
        ...(crumb
          ? [
              {
                label: project?.name ?? "Project",
                href: `/projects/${projectId}`,
              },
              { label: crumb },
            ]
          : [{ label: project?.name ?? "Project" }]),
      ]}
    >
      <div className="max-w-6xl">
        {!workspace || projects === undefined ? (
          <p className="text-sm text-muted-foreground" role="status">
            Loading your project…
          </p>
        ) : !project ? (
          <section className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-1)]">
            <h1 className="text-2xl font-semibold">Project not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              This project may have been removed or you may not have access.
            </p>
            <Link
              className="mt-4 inline-block text-sm text-primary underline"
              href="/projects"
            >
              Back to projects
            </Link>
          </section>
        ) : (
          <>
            {header ? (
              header({ firmId: workspace.firmId, projectId })
            ) : (
              <PageHeading
                actions={
                  typeof actions === "function"
                    ? actions({ firmId: workspace.firmId, projectId })
                    : actions
                }
                description={
                  typeof description === "function"
                    ? description({ firmId: workspace.firmId, projectId })
                    : description
                }
                eyebrow={title ? project.name : project.siteName}
                title={title ?? project.name}
              />
            )}
            <ProjectTabs projectId={projectId} />
            {children({ firmId: workspace.firmId, projectId })}
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}

export function errorMessage(cause: unknown) {
  const value = cause instanceof Error ? cause.message : "";
  if (value.includes("OWNER_NOT_ON_PROJECT"))
    return "That person can't open this project, so they can't be named. Add them to the project first.";
  if (value.includes("CHANGE_NOT_APPROVED"))
    return "Impacts can be answered once the change is approved.";
  if (value.includes("INVALID_DETAILS"))
    return "Fill in the required fields (a reason is required) within the length limits.";
  if (value.includes("FORBIDDEN"))
    return "Your account cannot perform this action for this project.";
  if (value.includes("CONFLICT"))
    return "This changed while you were editing. Refresh and try again.";
  return "Couldn’t save this. Check the details and try again.";
}
