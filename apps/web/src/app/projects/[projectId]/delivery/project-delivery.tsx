"use client";

import { useMutation, useQuery } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Pill, formatDay, localToday } from "@/components/ui/panel";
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
      crumb="Deliverables"
      description="Design stages and the deliverables in each, with owner, reviewer and due date. A template is only a starting point; rename or add stages here."
      title="Deliverables"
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
  const today = localToday();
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
            className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]"
            key={stage._id}
          >
            <header className="flex items-baseline justify-between gap-3 border-b border-border/70 bg-background/60 px-5 py-3">
              <h2 className="text-[15px] font-semibold">{stage.name}</h2>
              <p className="text-xs text-muted-foreground">
                {stage.deliverables.length}{" "}
                {stage.deliverables.length === 1
                  ? "deliverable"
                  : "deliverables"}
                {stage.templateVersion
                  ? ` · from template v${stage.templateVersion}`
                  : ""}
              </p>
            </header>
            <DeliverableList
              data={data}
              rows={stage.deliverables}
              scope={scope}
            />
            <form
              className="flex flex-wrap items-end gap-2 border-t border-border/70 px-5 py-3 text-xs font-medium"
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
                <span className="sr-only">New deliverable in {stage.name}</span>
                <input
                  className={inputClass}
                  maxLength={200}
                  name="title"
                  placeholder={`Add a deliverable to ${stage.name}`}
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
            className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]"
          >
            <h2 className="border-b border-border/70 bg-background/60 px-5 py-3 text-[15px] font-semibold">
              Not in a stage
            </h2>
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
      <p className="px-5 py-4 text-sm text-muted-foreground">
        No deliverables yet.
      </p>
    );
  const nameOf = (subject: string | undefined) =>
    subject
      ? (data.people.find((person) => person.subject === subject)?.label ??
        "Former member")
      : undefined;
  return (
    <>
      <div className="hidden grid-cols-[minmax(0,1fr)_9rem_9rem_7rem_9rem_4rem] gap-3 border-b border-border/70 px-5 py-2 text-xs font-medium text-muted-foreground lg:grid">
        <span>Deliverable</span>
        <span>Owner</span>
        <span>Reviewer</span>
        <span>Due</span>
        <span>Status</span>
        <span className="sr-only">Edit</span>
      </div>
      <ul className="divide-y divide-border/70 text-sm">
        {rows.map((row) => (
          <DeliverableRow
            allRows={allRows}
            change={change}
            key={row._id}
            nameOf={nameOf}
            people={data.people}
            row={row}
            scope={scope}
            setError={setError}
            setStatus={setStatus}
          />
        ))}
      </ul>
      {error ? (
        <p className="px-5 py-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}

function DeliverableRow({
  row,
  allRows,
  people,
  scope,
  nameOf,
  change,
  setStatus,
  setError,
}: {
  row: Matrix["unstaged"][number];
  allRows: Matrix["unstaged"];
  people: Matrix["people"];
  scope: ProjectScope;
  nameOf: (subject: string | undefined) => string | undefined;
  change: (
    deliverableId: Id<"projectDeliverables">,
    patch: {
      ownerSubject?: string | null;
      reviewerSubject?: string | null;
      dueDate?: string | null;
    },
  ) => Promise<void>;
  setStatus: ReturnType<
    typeof useMutation<typeof api.projectDelivery.setWorkStatus>
  >;
  setError: (value: string | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const tone =
    row.workStatus === "accepted"
      ? "good"
      : row.overdue || row.workStatus === "returned"
        ? "danger"
        : row.workStatus === "submitted"
          ? "info"
          : "neutral";
  const context =
    [
      row.discipline,
      row.rooms.length ? `Rooms ${row.rooms.join(", ")}` : "",
      row.systems.length ? `Systems ${row.systems.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join(" · ") || "No room or system context yet";
  return (
    <li className="px-5 py-3">
      <div className="grid gap-x-3 gap-y-1 lg:grid-cols-[minmax(0,1fr)_9rem_9rem_7rem_9rem_4rem] lg:items-center">
        <div className="min-w-0">
          <p className="truncate font-medium">{row.title}</p>
          <p className="truncate text-xs text-muted-foreground">{context}</p>
        </div>
        <p className="truncate text-[13px]">
          <span className="text-muted-foreground lg:hidden">Owner: </span>
          {nameOf(row.ownerSubject) ?? (
            <span className="text-muted-foreground">Unassigned</span>
          )}
        </p>
        <p className="truncate text-[13px]">
          <span className="text-muted-foreground lg:hidden">Reviewer: </span>
          {nameOf(row.reviewerSubject) ?? (
            <span className="text-muted-foreground">Unassigned</span>
          )}
        </p>
        <p
          className={`readout text-xs ${row.overdue ? "text-destructive" : ""}`}
        >
          {row.dueDate ? formatDay(row.dueDate) : "No date"}
        </p>
        <span className="flex flex-wrap gap-1">
          <Pill tone={tone}>
            {row.overdue && row.workStatus !== "accepted"
              ? "Overdue"
              : statusLabels[row.workStatus]}
          </Pill>
          {row.unresolvedImpacts ? (
            <Pill tone="attention">{row.unresolvedImpacts} impact</Pill>
          ) : null}
        </span>
        <span className="lg:text-right">
          {row.workStatus !== "accepted" ? (
            <Button
              aria-expanded={editing}
              onClick={() => setEditing((value) => !value)}
              size="sm"
              type="button"
              variant="ghost"
            >
              {editing ? "Done" : "Edit"}
            </Button>
          ) : null}
        </span>
      </div>
      {row.needsReassignment ? (
        <p className="mt-1 text-xs text-destructive" role="alert">
          The owner or reviewer can no longer open this project. Assign someone
          else.
        </p>
      ) : null}
      {editing ? (
        <div className="mt-3 grid gap-3 rounded-xl border border-border bg-background p-3 sm:grid-cols-4">
          <PersonSelect
            label="Owner"
            onChange={(value) => change(row._id, { ownerSubject: value })}
            people={people}
            value={row.ownerSubject}
          />
          <PersonSelect
            label="Reviewer"
            onChange={(value) => change(row._id, { reviewerSubject: value })}
            people={people}
            value={row.reviewerSubject}
          />
          <label className="text-xs font-medium">
            Due
            <input
              className={inputClass}
              defaultValue={row.dueDate ?? ""}
              onBlur={(event) => {
                const value = event.target.value || null;
                if (value !== (row.dueDate ?? null))
                  void change(row._id, { dueDate: value });
              }}
              type="date"
            />
          </label>
          {row.workStatus === "not_started" ||
          row.workStatus === "in_progress" ? (
            <div className="flex items-end">
              <Button
                className="w-full"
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
                type="button"
                variant="outline"
              >
                {row.workStatus === "in_progress"
                  ? "Mark not started"
                  : "Start work"}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
      <ReviewPanel
        deliverableId={row._id}
        others={allRows}
        required={row.required ?? true}
        scope={scope}
      />
    </li>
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
