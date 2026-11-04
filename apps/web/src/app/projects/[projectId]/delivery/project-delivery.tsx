"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Readiness, ReviewPanel } from "./review-panel";
import {
  errorMessage,
  inputClass,
  ProjectPage,
  type ProjectScope,
} from "../project-page";

const statusLabels = {
  not_started: "Not started",
  in_progress: "In progress",
  submitted: "Submitted for review",
  returned: "Returned",
  accepted: "Accepted",
} as const;

export function ProjectDelivery() {
  return (
    <ProjectPage
      crumb="Stages and assignments"
      description="Design stages and the deliverables in each, with owner, reviewer and due date. Stages are yours to rename or add; a template is only a starting point."
      title="Stages and deliverables"
    >
      {(scope) => (
        <>
          <Readiness scope={scope} />
          <Stages scope={scope} />
        </>
      )}
    </ProjectPage>
  );
}

function Stages({ scope }: { scope: ProjectScope }) {
  const today = new Date().toISOString().slice(0, 10);
  const data = useQuery(api.projectDelivery.matrix, { ...scope, today });
  const templates = useQuery(api.projectDelivery.templates, {
    firmId: scope.firmId,
  });
  const instantiate = useMutation(api.projectDelivery.instantiate);
  const addStage = useMutation(api.projectDelivery.addStage);
  const addDeliverable = useMutation(api.projectImpact.createDeliverable);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<unknown>) {
    setError(null);
    setBusy(true);
    try {
      await task();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  if (data === undefined)
    return (
      <p className="mt-6 text-sm text-muted-foreground" role="status">
        Loading stages…
      </p>
    );
  const empty = data.stages.length === 0 && data.unstaged.length === 0;
  return (
    <>
      {empty ? (
        <section className="mt-6 rounded-2xl border border-dashed border-border p-6">
          <h2 className="text-[15px] font-semibold">Start from a template</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick a starting point. It is copied into this project, so you can
            change it here without touching other projects.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {templates?.templates.map((template) => (
              <Button
                disabled={busy}
                key={template.ref}
                onClick={() =>
                  run(() =>
                    instantiate({ ...scope, templateRef: template.ref }),
                  )
                }
                type="button"
                variant="outline"
              >
                {template.name}
                {template.source === "firm" ? ` v${template.version}` : ""}
              </Button>
            ))}
          </div>
        </section>
      ) : null}
      {error ? (
        <p className="mt-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <div className="mt-6 grid gap-4">
        {data.stages.map((stage) => (
          <section
            aria-label={stage.name}
            className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)]"
            key={stage._id}
          >
            <h2 className="text-[15px] font-semibold">{stage.name}</h2>
            {stage.templateVersion ? (
              <p className="text-xs text-muted-foreground">
                From template version {stage.templateVersion}
              </p>
            ) : null}
            <DeliverableList
              data={data}
              rows={stage.deliverables}
              scope={scope}
            />
            <form
              className="mt-3 flex flex-wrap items-end gap-2 text-xs font-medium"
              onSubmit={(event: FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                const form = event.currentTarget;
                const title = String(new FormData(form).get("title") || "");
                void run(async () => {
                  await addDeliverable({
                    ...scope,
                    title,
                    stageId: stage._id,
                  });
                  form.reset();
                });
              }}
            >
              <label className="grow">
                Add a deliverable
                <input
                  className={inputClass}
                  maxLength={200}
                  name="title"
                  required
                />
              </label>
              <Button size="sm" type="submit" variant="outline">
                Add
              </Button>
            </form>
          </section>
        ))}
        {data.unstaged.length ? (
          <section
            aria-label="Not in a stage"
            className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)]"
          >
            <h2 className="text-[15px] font-semibold">Not in a stage</h2>
            <DeliverableList data={data} rows={data.unstaged} scope={scope} />
          </section>
        ) : null}
      </div>
      <form
        className="mt-4 flex flex-wrap items-end gap-2 text-xs font-medium"
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          const form = event.currentTarget;
          const name = String(new FormData(form).get("name") || "");
          void run(async () => {
            await addStage({ ...scope, name });
            form.reset();
          });
        }}
      >
        <label>
          New stage
          <input className={inputClass} maxLength={100} name="name" required />
        </label>
        <Button type="submit" variant="outline">
          Add stage
        </Button>
        <Link
          className="text-primary underline"
          href={`/projects/${scope.projectId}/impact`}
        >
          Change impact
        </Link>
      </form>
    </>
  );
}

type Matrix = NonNullable<
  ReturnType<typeof useQuery<typeof api.projectDelivery.matrix>>
>;

function DeliverableList({
  data,
  rows,
  scope,
}: {
  data: Matrix;
  rows: Matrix["unstaged"];
  scope: ProjectScope;
}) {
  const allRows = [
    ...data.stages.flatMap((stage) => stage.deliverables),
    ...data.unstaged,
  ];
  const assign = useMutation(api.projectDelivery.assign);
  const setStatus = useMutation(api.projectDelivery.setWorkStatus);
  const [error, setError] = useState<string | null>(null);

  async function change(
    deliverableId: Id<"projectDeliverables">,
    patch: {
      ownerSubject?: string | null;
      reviewerSubject?: string | null;
      dueDate?: string | null;
    },
  ) {
    setError(null);
    try {
      await assign({ ...scope, deliverableId, ...patch });
    } catch (cause) {
      setError(
        cause instanceof Error &&
          cause.message.includes("DELIVERABLE_COMPLETED")
          ? "This output was accepted, so its assignment is closed."
          : errorMessage(cause),
      );
    }
  }

  if (!rows.length)
    return (
      <p className="mt-2 text-sm text-muted-foreground">No deliverables yet.</p>
    );
  return (
    <>
      <ul className="mt-3 grid gap-2 text-sm">
        {rows.map((row) => (
          <li className="rounded-xl border border-border p-3" key={row._id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">
                {row.title}
                {row.discipline ? ` · ${row.discipline}` : ""}
              </p>
              <p className="text-xs text-muted-foreground">
                {statusLabels[row.workStatus]}
                {row.overdue ? " · Overdue" : ""}
                {row.unresolvedImpacts
                  ? ` · ${row.unresolvedImpacts} unanswered change impact${row.unresolvedImpacts === 1 ? "" : "s"}`
                  : ""}
              </p>
            </div>
            {row.needsReassignment ? (
              <p className="text-xs text-destructive" role="alert">
                The owner or reviewer can no longer open this project. Assign
                someone else.
              </p>
            ) : null}
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              <PersonSelect
                label="Owner"
                onChange={(value) => change(row._id, { ownerSubject: value })}
                people={data.people}
                value={row.ownerSubject}
              />
              <PersonSelect
                label="Reviewer"
                onChange={(value) =>
                  change(row._id, { reviewerSubject: value })
                }
                people={data.people}
                value={row.reviewerSubject}
              />
              <label className="text-xs font-medium">
                Due
                <input
                  className={inputClass}
                  defaultValue={row.dueDate ?? ""}
                  disabled={row.workStatus === "accepted"}
                  onBlur={(event) => {
                    const value = event.target.value || null;
                    if (value !== (row.dueDate ?? null))
                      void change(row._id, { dueDate: value });
                  }}
                  type="date"
                />
              </label>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>
                {[
                  row.rooms.length ? `Rooms ${row.rooms.join(", ")}` : "",
                  row.systems.length ? `Systems ${row.systems.join(", ")}` : "",
                ]
                  .filter(Boolean)
                  .join(" · ") || "No room or system context yet"}
              </span>
              {row.workStatus === "not_started" ||
              row.workStatus === "in_progress" ? (
                <Button
                  onClick={() =>
                    setStatus({
                      ...scope,
                      deliverableId: row._id,
                      status:
                        row.workStatus === "in_progress"
                          ? "not_started"
                          : "in_progress",
                    }).catch((cause) => setError(errorMessage(cause)))
                  }
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  {row.workStatus === "in_progress"
                    ? "Mark not started"
                    : "Start work"}
                </Button>
              ) : null}
            </div>
            <ReviewPanel
              deliverableId={row._id}
              others={allRows}
              required={row.required ?? true}
              scope={scope}
            />
          </li>
        ))}
      </ul>
      {error ? (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}

function PersonSelect({
  label,
  people,
  value,
  onChange,
}: {
  label: string;
  people: Matrix["people"];
  value: string | undefined;
  onChange: (value: string | null) => void;
}) {
  return (
    <label className="text-xs font-medium">
      {label}
      <select
        className={inputClass}
        onChange={(event) => onChange(event.target.value || null)}
        value={value ?? ""}
      >
        <option value="">Unassigned</option>
        {value && !people.some((person) => person.subject === value) ? (
          <option value={value}>Former member</option>
        ) : null}
        {people.map((person) => (
          <option key={person.subject} value={person.subject}>
            {person.label}
          </option>
        ))}
      </select>
    </label>
  );
}
