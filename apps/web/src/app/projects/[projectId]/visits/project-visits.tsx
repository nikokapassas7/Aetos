"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { ProjectPage, type ProjectScope } from "../project-page";
import { SiteVisitButton } from "../site-visit-button";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function ProjectVisits() {
  return (
    <ProjectPage
      crumb="Site visits"
      description="Visits gather on-site evidence for the project record. Observations reach the record only as change proposals for a reviewer."
      title="Site visits"
    >
      {(scope) => <VisitList scope={scope} />}
    </ProjectPage>
  );
}

function PlannedDate({
  scope,
  visitId,
  value,
}: {
  scope: ProjectScope;
  visitId: Id<"siteVisits">;
  value: string | undefined;
}) {
  const setVisitDate = useMutation(api.projectMilestones.setVisitDate);
  const [error, setError] = useState(false);
  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      Planned date
      <input
        aria-label="Planned date"
        className="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground"
        defaultValue={value ?? ""}
        onChange={(event) => {
          setError(false);
          setVisitDate({
            ...scope,
            visitId,
            plannedDate: event.target.value || null,
          }).catch(() => setError(true));
        }}
        type="date"
      />
      {error ? (
        <span className="text-destructive" role="alert">
          Couldn’t save
        </span>
      ) : null}
    </label>
  );
}

function VisitList({ scope }: { scope: ProjectScope }) {
  const projects = useQuery(api.preparation.listProjects, {
    firmId: scope.firmId,
  });
  const visits = projects
    ?.find((project) => project._id === scope.projectId)
    ?.visits.slice()
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold tracking-[-0.025em]">
          Visits
        </h2>
        <SiteVisitButton scope={scope} />
      </div>
      {visits === undefined ? (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          Loading visits…
        </p>
      ) : visits.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
          No site visits yet. Set one up when you need to check conditions on
          site.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]">
          {visits.map((visit) => (
            <li
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              key={visit._id}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{visit.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Set up {dateFormat.format(visit.createdAt)} ·{" "}
                  {visit.equipmentListState === "imported"
                    ? "Equipment list added"
                    : "Equipment list needed"}
                </p>
              </div>
              <PlannedDate
                scope={scope}
                value={visit.plannedDate}
                visitId={visit._id}
              />
              <div className="flex flex-wrap gap-3 text-sm">
                <Link
                  className="text-primary underline"
                  href={`/visits/${visit._id}/prepare`}
                >
                  Prepare
                </Link>
                <Link
                  className="text-primary underline"
                  href={`/visits/${visit._id}/review`}
                >
                  Review evidence
                </Link>
                <Link
                  className="text-primary underline"
                  href={`/visits/${visit._id}/reconcile`}
                >
                  Reconcile
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
