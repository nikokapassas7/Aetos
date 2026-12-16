"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ChevronRight, Plus, Search, Settings2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Modal, inputClass } from "@/components/ui/modal";
import { EmptyState, Pill, formatDay, localToday } from "@/components/ui/panel";
import { cn } from "@/lib/utils";
import {
  errorMessage,
  ProjectActions,
  ProjectPage,
  secondaryLink,
  type ProjectScope,
} from "../project-page";

export type Matrix = FunctionReturnType<typeof api.projectDelivery.matrix>;
export type DeliverableRow = Matrix["unstaged"][number];

export const statusLabels = {
  not_started: "Not started",
  in_progress: "In progress",
  submitted: "In review",
  returned: "Returned",
  accepted: "Accepted",
} as const;

export function StatusPill({ row }: { row: DeliverableRow }) {
  if (row.overdue) return <Pill tone="danger">Overdue</Pill>;
  const tone =
    row.workStatus === "accepted"
      ? "good"
      : row.workStatus === "submitted"
        ? "info"
        : row.workStatus === "returned"
          ? "attention"
          : "neutral";
  return <Pill tone={tone}>{statusLabels[row.workStatus]}</Pill>;
}

/** A small coloured tag for the stage a deliverable belongs to. */
export function StageTag({ name }: { name?: string }) {
  if (!name) return <span className="text-xs text-muted-foreground">-</span>;
  return (
    <span className="inline-flex max-w-full items-center rounded-md bg-primary/8 px-2 py-0.5 text-xs font-medium text-primary ring-1 ring-primary/15 ring-inset">
      <span className="truncate">{name}</span>
    </span>
  );
}

export function ProjectDelivery() {
  return (
    <ProjectPage>{(scope) => <DeliverableList scope={scope} />}</ProjectPage>
  );
}

function DeliverableList({ scope }: { scope: ProjectScope }) {
  const today = localToday();
  const data = useQuery(api.projectDelivery.matrix, { ...scope, today });
  const [stage, setStage] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [managing, setManaging] = useState(false);

  const rows = useMemo(() => {
    if (!data) return [];
    const all = [
      ...data.stages.flatMap((s) =>
        s.deliverables.map((row) => ({ row, stageName: s.name })),
      ),
      ...data.unstaged.map((row) => ({ row, stageName: undefined })),
    ];
    const text = query.trim().toLowerCase();
    return all.filter(
      ({ row }) =>
        (stage === "all" ||
          (stage === "none" ? !row.stageId : row.stageId === stage)) &&
        (!text ||
          `${row.title} ${row.discipline ?? ""} ${row.ownerLabel ?? ""}`
            .toLowerCase()
            .includes(text)),
    );
  }, [data, query, stage]);

  if (data === undefined)
    return (
      <p className="mt-6 text-sm text-muted-foreground" role="status">
        Loading deliverables…
      </p>
    );

  const total = data.stages.reduce(
    (sum, s) => sum + s.deliverables.length,
    data.unstaged.length,
  );
  if (total === 0 && data.stages.length === 0)
    return <StartFromTemplate scope={scope} />;

  const chips = [
    { key: "all", label: "All", count: total },
    ...data.stages.map((s) => ({
      key: s._id as string,
      label: s.name,
      count: s.deliverables.length,
    })),
    ...(data.unstaged.length
      ? [{ key: "none", label: "No stage", count: data.unstaged.length }]
      : []),
  ];

  return (
    <div>
      <ProjectActions>
        <Link
          className={secondaryLink}
          href={`/projects/${scope.projectId}/issues`}
        >
          Issued packages
        </Link>
        <Button
          className="h-9 px-3"
          onClick={() => setManaging(true)}
          type="button"
          variant="outline"
        >
          <Settings2 aria-hidden="true" />
          Stages
        </Button>
        <Button
          className="h-9 px-3"
          onClick={() => setAdding(true)}
          type="button"
        >
          <Plus aria-hidden="true" />
          Add deliverable
        </Button>
      </ProjectActions>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          aria-label="Filter by stage"
          className="flex flex-wrap gap-1.5"
          role="group"
        >
          {chips.map((chip) => (
            <button
              aria-pressed={stage === chip.key}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors",
                stage === chip.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:bg-secondary",
              )}
              key={chip.key}
              onClick={() => setStage(chip.key)}
              type="button"
            >
              {chip.label}
              <span
                className={cn(
                  "readout text-xs",
                  stage === chip.key
                    ? "text-primary-foreground/80"
                    : "text-muted-foreground",
                )}
              >
                {chip.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      <section className="mt-4 overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]">
        <div className="border-b border-border/70 px-4 py-3 sm:px-5">
          <label className="relative block max-w-sm">
            <span className="sr-only">Search deliverables</span>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              className="h-9 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title, discipline or owner"
              value={query}
            />
          </label>
        </div>
        {rows.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No deliverables here">
              {query
                ? "Nothing matches that search."
                : "Add one with the button above."}
            </EmptyState>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="hidden text-left text-xs text-muted-foreground md:table-header-group">
              <tr className="border-b border-border/70">
                <th className="px-5 py-2.5 font-medium">Deliverable</th>
                <th className="px-3 py-2.5 font-medium">Stage</th>
                <th className="px-3 py-2.5 font-medium">Owner</th>
                <th className="px-3 py-2.5 font-medium">Due</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {rows.map(({ row, stageName }) => {
                const href = `/projects/${scope.projectId}/delivery/${row._id}`;
                return (
                  <tr
                    className="group relative transition-colors hover:bg-secondary/50"
                    key={row._id}
                  >
                    <td className="px-5 py-3">
                      <Link
                        className="font-medium after:absolute after:inset-0 group-hover:text-primary"
                        href={href}
                      >
                        {row.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground md:hidden">
                        {[
                          stageName,
                          row.ownerLabel,
                          row.dueDate ? `Due ${formatDay(row.dueDate)}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {row.discipline ? (
                        <p className="mt-0.5 hidden text-xs text-muted-foreground md:block">
                          {row.discipline}
                        </p>
                      ) : null}
                    </td>
                    <td className="hidden px-3 py-3 md:table-cell">
                      <StageTag name={stageName} />
                    </td>
                    <td className="hidden px-3 py-3 md:table-cell">
                      {row.ownerLabel ?? (
                        <span className="text-muted-foreground">
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td
                      className={cn(
                        "readout hidden px-3 py-3 text-[13px] md:table-cell",
                        row.overdue && "text-destructive",
                      )}
                    >
                      {row.dueDate ? formatDay(row.dueDate) : "-"}
                    </td>
                    <td className="px-3 py-3 text-right md:text-left">
                      <StatusPill row={row} />
                    </td>
                    <td className="pr-4 text-muted-foreground">
                      <ChevronRight aria-hidden="true" className="size-4" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <AddDeliverableDialog
        data={data}
        defaultStage={
          stage !== "all" && stage !== "none"
            ? (stage as Id<"projectStages">)
            : undefined
        }
        onClose={() => setAdding(false)}
        open={adding}
        scope={scope}
      />
      <StagesDialog
        data={data}
        onClose={() => setManaging(false)}
        open={managing}
        scope={scope}
      />
    </div>
  );
}

function AddDeliverableDialog({
  scope,
  data,
  open,
  onClose,
  defaultStage,
}: {
  scope: ProjectScope;
  data: Matrix;
  open: boolean;
  onClose: () => void;
  defaultStage?: Id<"projectStages">;
}) {
  const create = useMutation(api.projectImpact.createDeliverable);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const get = (name: string) => String(values.get(name) || "") || undefined;
    setBusy(true);
    setError(null);
    try {
      await create({
        ...scope,
        title: get("title") ?? "",
        stageId: get("stageId") as Id<"projectStages"> | undefined,
        ownerSubject: get("owner"),
        reviewerSubject: get("reviewer"),
        dueDate: get("dueDate"),
        discipline: get("discipline"),
      });
      onClose();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal onClose={onClose} open={open} title="Add deliverable">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={handleSubmit}>
        <label className="text-sm font-medium sm:col-span-2">
          Title
          <input
            autoFocus
            className={inputClass}
            maxLength={200}
            name="title"
            placeholder="Mechanical plans, level 2"
            required
          />
        </label>
        <label className="text-sm font-medium">
          Stage
          <select
            className={inputClass}
            defaultValue={defaultStage ?? ""}
            name="stageId"
          >
            <option value="">No stage</option>
            {data.stages.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Discipline
          <input
            className={inputClass}
            maxLength={100}
            name="discipline"
            placeholder="Mechanical"
          />
        </label>
        <label className="text-sm font-medium">
          Owner
          <select className={inputClass} name="owner">
            <option value="">Unassigned</option>
            {data.people.map((p) => (
              <option key={p.subject} value={p.subject}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Reviewer
          <select className={inputClass} name="reviewer">
            <option value="">Unassigned</option>
            {data.people.map((p) => (
              <option key={p.subject} value={p.subject}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Due date
          <input className={inputClass} name="dueDate" type="date" />
        </label>
        <div className="flex items-end justify-end gap-2 sm:col-span-2">
          {error ? (
            <p className="mr-auto text-[13px] text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <Button onClick={onClose} type="button" variant="outline">
            Cancel
          </Button>
          <Button disabled={busy} pending={busy} type="submit">
            {busy ? "Adding…" : "Add"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function StagesDialog({
  scope,
  data,
  open,
  onClose,
}: {
  scope: ProjectScope;
  data: Matrix;
  open: boolean;
  onClose: () => void;
}) {
  const addStage = useMutation(api.projectDelivery.addStage);
  const renameStage = useMutation(api.projectDelivery.renameStage);
  const [error, setError] = useState<string | null>(null);

  async function run(task: () => Promise<unknown>) {
    setError(null);
    try {
      await task();
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  return (
    <Modal
      description="Stages are the tags deliverables are grouped by, like Permit, Tender or Construction."
      onClose={onClose}
      open={open}
      title="Stages"
    >
      <ul className="grid gap-2">
        {data.stages.map((s) => (
          <li key={s._id}>
            <input
              aria-label={`Rename ${s.name}`}
              className={inputClass}
              defaultValue={s.name}
              maxLength={100}
              onBlur={(event) => {
                const name = event.currentTarget.value.trim();
                if (name && name !== s.name)
                  void run(() =>
                    renameStage({ ...scope, stageId: s._id, name }),
                  );
              }}
            />
          </li>
        ))}
      </ul>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const name = String(new FormData(form).get("name") || "").trim();
          if (!name) return;
          void run(async () => {
            await addStage({ ...scope, name });
            form.reset();
          });
        }}
      >
        <input
          aria-label="New stage name"
          className={cn(inputClass, "mt-0")}
          maxLength={100}
          name="name"
          placeholder="New stage, for example Tender"
        />
        <Button type="submit" variant="outline">
          Add
        </Button>
      </form>
      {error ? (
        <p className="mt-3 text-[13px] text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <div className="mt-5 flex justify-end">
        <Button onClick={onClose} type="button">
          Done
        </Button>
      </div>
    </Modal>
  );
}

function StartFromTemplate({ scope }: { scope: ProjectScope }) {
  const templates = useQuery(api.projectDelivery.templates, {
    firmId: scope.firmId,
  });
  const instantiate = useMutation(api.projectDelivery.instantiate);
  const addStage = useMutation(api.projectDelivery.addStage);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(task: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <EmptyState
        action={
          <div className="flex flex-wrap justify-center gap-2">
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
              </Button>
            ))}
            <Button
              disabled={busy}
              onClick={() => run(() => addStage({ ...scope, name: "Design" }))}
              type="button"
              variant="ghost"
            >
              Start empty
            </Button>
          </div>
        }
        title="No deliverables yet"
      >
        Start from a list of typical deliverables. It is copied into this
        project, so you can rename or remove anything.
      </EmptyState>
      {error ? (
        <p className="mt-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
