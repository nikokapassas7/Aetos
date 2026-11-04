"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { api } from "../../../../../convex/_generated/api";
import {
  NoWorkspace,
  PageHeading,
  SignedInOnly,
  WorkspaceShell,
} from "@/components/workspace-shell";

const statusLabels = {
  not_started: "Not started",
  in_progress: "In progress",
  submitted: "Submitted for review",
  returned: "Returned",
  accepted: "Accepted",
} as const;

export function MyWork() {
  return (
    <SignedInOnly>
      <MyWorkContent />
    </SignedInOnly>
  );
}

function MyWorkContent() {
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const today = new Date().toISOString().slice(0, 10);
  const items = useQuery(
    api.projectDelivery.myWork,
    workspace ? { firmId: workspace.firmId, today } : "skip",
  );
  if (workspace === null) return <NoWorkspace />;
  const groups = new Map<string, NonNullable<typeof items>>();
  for (const item of items ?? []) {
    const key = `${item.projectId}|${item.stageName ?? "No stage"}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return (
    <WorkspaceShell active="work" crumbs={[{ label: "My work" }]}>
      <div className="max-w-5xl">
        <PageHeading
          description="Deliverables you own or review, grouped by project and stage with the due date and engineering context. Open the project’s stage view to see everyone’s work."
          title="My work"
        />
        {items === undefined ? (
          <p className="mt-6 text-sm text-muted-foreground" role="status">
            Loading your work…
          </p>
        ) : items.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
            Nothing is assigned to you. Owners and reviewers are set on each
            project’s stage view.
          </p>
        ) : (
          <div className="mt-6 grid gap-5">
            {[...groups.entries()].map(([key, rows]) => (
              <section
                aria-label={`${rows[0].projectName} ${rows[0].stageName ?? "No stage"}`}
                className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)]"
                key={key}
              >
                <h2 className="text-[15px] font-semibold">
                  <Link
                    className="text-primary underline"
                    href={`/projects/${rows[0].projectId}/delivery`}
                  >
                    {rows[0].projectName}
                  </Link>{" "}
                  · {rows[0].stageName ?? "No stage"}
                </h2>
                <ul className="mt-3 grid gap-2 text-sm">
                  {rows.map((row) => (
                    <li
                      className="rounded-xl border border-border p-3"
                      key={row.deliverableId}
                    >
                      <p className="font-medium">
                        {row.title}
                        {row.overdue ? (
                          <span className="ml-2 text-xs text-destructive">
                            Overdue
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {row.roles.join(" and ")} ·{" "}
                        {row.dueDate ? `Due ${row.dueDate}` : "No due date"} ·{" "}
                        {statusLabels[row.workStatus]}
                        {row.rooms.length
                          ? ` · Rooms ${row.rooms.join(", ")}`
                          : ""}
                        {row.systems.length
                          ? ` · Systems ${row.systems.join(", ")}`
                          : ""}
                      </p>
                      {row.equipment.length ? (
                        <p className="text-xs">
                          Equipment:{" "}
                          {row.equipment.map((item) => item.label).join(", ")} ·{" "}
                          <Link
                            className="text-primary underline"
                            href={`/projects/${row.projectId}/equipment`}
                          >
                            Open lookup
                          </Link>
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
