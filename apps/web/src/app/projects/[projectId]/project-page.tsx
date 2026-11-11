"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { useParams, usePathname, useSearchParams } from "next/navigation";
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import {
  NoWorkspace,
  SignedInOnly,
  WorkspaceShell,
} from "@/components/workspace-shell";
import { ProjectHeader } from "./project-header";
import { currentTab, ProjectTabs } from "./project-tabs";

export type ProjectScope = { firmId: Id<"firms">; projectId: Id<"projects"> };

export const inputClass =
  "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal";

/** A quiet link styled like an outline button, for tab-bar actions. */
export const secondaryLink =
  "inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium hover:bg-muted";

type FrameContext = {
  scope: ProjectScope;
  actionSlot: HTMLElement | null;
};

const ProjectFrameContext = createContext<FrameContext | null>(null);

/** The project the current screen belongs to. Only valid inside the frame. */
export function useProjectScope() {
  const context = useContext(ProjectFrameContext);
  if (!context) throw new Error("useProjectScope outside the project frame");
  return context.scope;
}

/**
 * The frame every project screen shares, rendered once by the project
 * layout: breadcrumbs, the project header and the tab bar stay in the same
 * place while the tab content below changes. Pages put their buttons into
 * the tab bar with <ProjectActions>.
 */
export function ProjectFrame({ children }: { children: ReactNode }) {
  const compact = useSearchParams().get("view") === "compact";
  // The pop-out equipment lookup is a small standalone window.
  if (compact) return <SignedInOnly>{children}</SignedInOnly>;
  return (
    <SignedInOnly>
      <FrameContent>{children}</FrameContent>
    </SignedInOnly>
  );
}

function FrameContent({ children }: { children: ReactNode }) {
  const { projectId: rawProjectId } = useParams<{ projectId: string }>();
  const projectId = rawProjectId as Id<"projects">;
  const pathname = usePathname() ?? "";
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const projects = useQuery(
    api.preparation.listProjects,
    workspace ? { firmId: workspace.firmId } : "skip",
  );
  const [actionSlot, setActionSlot] = useState<HTMLElement | null>(null);
  const firmId = workspace?.firmId;
  const scope = useMemo(
    () => (firmId ? { firmId, projectId } : null),
    [firmId, projectId],
  );
  const context = useMemo(
    () => (scope ? { scope, actionSlot } : null),
    [scope, actionSlot],
  );
  const project = projects?.find((item) => item._id === projectId);
  const tab = currentTab(projectId, pathname);
  if (workspace === null) return <NoWorkspace />;
  return (
    <WorkspaceShell
      active="projects"
      crumbs={[
        { label: "Projects", href: "/projects" },
        ...(tab.key === "overview"
          ? [{ label: project?.name ?? "Project" }]
          : [
              {
                label: project?.name ?? "Project",
                href: `/projects/${projectId}`,
              },
              { label: tab.label },
            ]),
      ]}
    >
      <div className="max-w-6xl">
        {!context || projects === undefined ? (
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
          <ProjectFrameContext.Provider value={context}>
            <ProjectHeader scope={context.scope} />
            <ProjectTabs actionSlot={setActionSlot} projectId={projectId} />
            <div className="mt-6">{children}</div>
          </ProjectFrameContext.Provider>
        )}
      </div>
    </WorkspaceShell>
  );
}

/** Buttons for the current tab, shown at the right of the tab bar. */
export function ProjectActions({ children }: { children: ReactNode }) {
  const slot = useContext(ProjectFrameContext)?.actionSlot;
  return slot ? createPortal(children, slot) : null;
}

/**
 * A project tab's content. The shared frame (header and tabs) comes from the
 * project layout; this adds the tab's buttons and passes the project scope.
 */
export function ProjectPage({
  actions,
  children,
}: {
  actions?: ReactNode | ((scope: ProjectScope) => ReactNode);
  children: (scope: ProjectScope) => ReactNode;
}) {
  const scope = useProjectScope();
  return (
    <>
      {actions ? (
        <ProjectActions>
          {typeof actions === "function" ? actions(scope) : actions}
        </ProjectActions>
      ) : null}
      {children(scope)}
    </>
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
  if (value.includes("FORBIDDEN_READ_ONLY"))
    return "You can view this project but not change it. A Segment Lead can put you on the project.";
  if (value.includes("FORBIDDEN"))
    return "Your account cannot perform this action for this project.";
  if (value.includes("CONFLICT"))
    return "This changed while you were editing. Refresh and try again.";
  return "Couldn’t save this. Check the details and try again.";
}
