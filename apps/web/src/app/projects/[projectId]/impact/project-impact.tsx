"use client";

import { revLabel } from "@/lib/utils";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import {
  errorMessage,
  inputClass,
  ProjectPage,
  type ProjectScope,
} from "../project-page";
import { dispositionLabels } from "../changes/impact-panel";

type Status = "pending" | "returned" | "approved" | "rejected" | "withdrawn";

function splitList(raw: FormDataEntryValue | null) {
  return String(raw ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function show(value: string | number | boolean | undefined, unit?: string) {
  if (value === undefined || value === "") return "Not set";
  return `${String(value)}${unit ? ` ${unit}` : ""}`;
}

export function ProjectImpact() {
  const { projectId } = useParams<{ projectId: string }>();
  return (
    <ProjectPage
      crumb="Change impact"
      description="Deliverables the project tracks, and the changes that may affect them. Impact is a prompt to check, not a finding that every affected output has been identified."
      title="Change impact and timeline"
      actions={
        <Link
          className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"
          href={`/projects/${projectId}/changes`}
        >
          Back to change review
        </Link>
      }
    >
      {(scope) => (
        <>
          <Deliverables scope={scope} />
          <Timeline scope={scope} />
        </>
      )}
    </ProjectPage>
  );
}

function Deliverables({ scope }: { scope: ProjectScope }) {
  const data = useQuery(api.projectImpact.deliverables, scope);
  const create = useMutation(api.projectImpact.createDeliverable);
  const [error, setError] = useState<string | null>(null);

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setError(null);
    try {
      await create({
        ...scope,
        title: String(values.get("title") || ""),
        discipline: String(values.get("discipline") || "") || undefined,
        rooms: splitList(values.get("rooms")),
        systems: splitList(values.get("systems")),
      });
      form.reset();
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  if (data === undefined)
    return (
      <p className="mt-6 text-sm text-muted-foreground" role="status">
        Loading deliverables…
      </p>
    );
  return (
    <section
      aria-label="Deliverables"
      className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)]"
    >
      <h2 className="text-[15px] font-semibold">
        Deliverables ({data.deliverables.length})
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        {data.unresolved
          ? `${data.unresolved} change impact${data.unresolved === 1 ? "" : "s"} still need an answer from an owner. `
          : "No unanswered change impacts. "}
        This is not an assurance that every affected output has been found.{" "}
        <Link
          className="text-primary underline"
          href={`/projects/${scope.projectId}/delivery`}
        >
          Stages and assignments
        </Link>
      </p>
      {data.deliverables.length ? (
        <ul className="mt-3 grid gap-2 text-sm">
          {data.deliverables.map((row) => (
            <li className="rounded-xl border border-border p-3" key={row._id}>
              <strong>{row.title}</strong>
              {row.discipline ? ` · ${row.discipline}` : ""}
              <p className="text-xs text-muted-foreground">
                Owner {row.ownerLabel ?? "not assigned"} · Rooms{" "}
                {row.rooms.join(", ") || "—"} · Systems{" "}
                {row.systems.join(", ") || "—"}
                {row.unresolvedImpacts
                  ? ` · ${row.unresolvedImpacts} unanswered impact${row.unresolvedImpacts === 1 ? "" : "s"}`
                  : ""}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
          No deliverables yet. Add the drawings, calculations and schedules this
          project issues so changes can point at them.
        </p>
      )}
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={onCreate}
      >
        <label className="text-xs font-medium">
          Title
          <input className={inputClass} maxLength={200} name="title" required />
        </label>
        <label className="text-xs font-medium">
          Discipline
          <input className={inputClass} maxLength={100} name="discipline" />
        </label>
        <label className="text-xs font-medium">
          Rooms covered (comma separated)
          <input className={inputClass} name="rooms" />
        </label>
        <label className="text-xs font-medium">
          Systems covered (comma separated)
          <input className={inputClass} name="systems" />
        </label>
        <div>
          <Button type="submit">Add deliverable</Button>
        </div>
      </form>
      {error ? (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}

function Timeline({ scope }: { scope: ProjectScope }) {
  const [room, setRoom] = useState("");
  const [system, setSystem] = useState("");
  const [discipline, setDiscipline] = useState("");
  const [status, setStatus] = useState<Status | "">("");
  const [deliverableId, setDeliverableId] = useState("");
  const entries = useQuery(api.projectImpact.timeline, {
    ...scope,
    room: room.trim() || undefined,
    system: system.trim() || undefined,
    discipline: discipline.trim() || undefined,
    status: status || undefined,
    deliverableId: (deliverableId || undefined) as
      Id<"projectDeliverables"> | undefined,
  });
  const catalog = useQuery(api.projectImpact.deliverables, scope);
  return (
    <section aria-label="Change timeline" className="mt-8">
      <h2 className="text-[15px] font-semibold">Recent changes</h2>
      <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs font-medium">
          Room
          <input
            className={inputClass}
            onChange={(e) => setRoom(e.target.value)}
            value={room}
          />
        </label>
        <label className="text-xs font-medium">
          System
          <input
            className={inputClass}
            onChange={(e) => setSystem(e.target.value)}
            value={system}
          />
        </label>
        <label className="text-xs font-medium">
          Discipline
          <input
            className={inputClass}
            onChange={(e) => setDiscipline(e.target.value)}
            value={discipline}
          />
        </label>
        <label className="text-xs font-medium">
          Status
          <select
            className={inputClass}
            onChange={(e) => setStatus(e.target.value as Status | "")}
            value={status}
          >
            <option value="">Any</option>
            <option value="pending">Awaiting review</option>
            <option value="approved">Approved</option>
            <option value="returned">Returned</option>
            <option value="rejected">Rejected</option>
            <option value="withdrawn">Withdrawn</option>
          </select>
        </label>
        <label className="text-xs font-medium">
          Deliverable
          <select
            className={inputClass}
            onChange={(e) => setDeliverableId(e.target.value)}
            value={deliverableId}
          >
            <option value="">Any</option>
            {catalog?.deliverables.map((row) => (
              <option key={row._id} value={row._id}>
                {row.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      {entries === undefined ? (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          Loading changes…
        </p>
      ) : entries.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
          No changes match these filters.
        </p>
      ) : (
        <ol className="mt-4 grid gap-3">
          {entries.map((entry) => (
            <li
              className="rounded-2xl border border-border bg-card p-4 text-sm shadow-[var(--shadow-1)]"
              key={entry.proposalId}
            >
              <p className="text-xs text-muted-foreground">
                {new Date(entry.when).toLocaleString()} ·{" "}
                {[entry.equipment.room, entry.equipment.system]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p className="font-semibold">
                {entry.equipment.label} · {entry.field}:{" "}
                {show(entry.previous.value, entry.previous.unit)} →{" "}
                {show(entry.proposed.value, entry.proposed.unit)}
              </p>
              <p className="text-muted-foreground">
                {entry.status} · {entry.reason}
                {entry.source
                  ? ` · Source ${entry.source.title} ${revLabel(entry.source.revision)}`
                  : entry.importRow
                    ? ` · Import row ${entry.importRow.rowNumber}`
                    : ""}
                {entry.decidedByLabel
                  ? ` · Decided by ${entry.decidedByLabel}: ${entry.decisionReason}`
                  : ""}
              </p>
              {entry.deliverables.length ? (
                <p className="mt-1 text-xs">
                  Potentially affects:{" "}
                  {entry.deliverables
                    .map(
                      (item) =>
                        `${item.title} (${dispositionLabels[item.disposition]})`,
                    )
                    .join("; ")}
                </p>
              ) : null}
              <Link
                className="mt-1 inline-block text-xs text-primary underline"
                href={`/projects/${scope.projectId}/changes`}
              >
                Open in change review
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
