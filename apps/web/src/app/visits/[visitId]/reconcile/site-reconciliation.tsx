"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import {
  NoWorkspace,
  PageHeading,
  SignedInOnly,
  WorkspaceShell,
} from "@/components/workspace-shell";
import { REGISTER_FIELD_LABELS } from "../../../projects/[projectId]/changes/change-review";
import { formatDateTime } from "@/lib/format";

const inputClass =
  "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal";

const statusLabels = {
  unresolved: "Needs a project record",
  noted: "Noted (not observed)",
  open: "Ready to send to change review",
  proposed: "Sent to change review",
  dismissed: "Dismissed",
} as const;

function newKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function errorText(cause: unknown) {
  const value = cause instanceof Error ? cause.message : "";
  if (value.includes("EVIDENCE_NOT_UPLOADED"))
    return "That evidence is still uploading. Attach it once the upload has finished.";
  if (value.includes("LOCATION_OR_EQUIPMENT_REQUIRED"))
    return "Choose the project equipment, or describe where you were if you are not sure.";
  if (value.includes("VALUE_REQUIRED") || value.includes("INVALID_VALUE_TYPE"))
    return "Enter the observed value, matching its type.";
  if (value.includes("NO_CHANGE"))
    return "That matches the current project value, so there is nothing to change.";
  if (value.includes("NOT_OPEN") || value.includes("NOT_PROPOSABLE"))
    return "This observation can’t be sent to review in its current state.";
  if (value.includes("INVALID_DETAILS"))
    return "Fill in the required fields within the length limits.";
  if (value.includes("FORBIDDEN"))
    return "Your account cannot do this for this visit.";
  return "Couldn’t save this. Check the details and try again.";
}

export function SiteReconciliation({ visitId }: { visitId: string }) {
  return (
    <SignedInOnly>
      <Content visitId={visitId as Id<"siteVisits">} />
    </SignedInOnly>
  );
}

function Content({ visitId }: { visitId: Id<"siteVisits"> }) {
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const scope = workspace ? { firmId: workspace.firmId, visitId } : "skip";
  const data = useQuery(api.siteReconciliation.forVisit, scope);
  const evidence = useQuery(
    api.evidence.listForVisit,
    workspace ? { firmId: workspace.firmId, visitId } : "skip",
  );
  const record = useMutation(api.siteReconciliation.record);
  const propose = useMutation(api.siteReconciliation.propose);
  const dismiss = useMutation(api.siteReconciliation.dismiss);
  const resolve = useMutation(api.siteReconciliation.resolveEquipment);
  const setTargets = useMutation(api.siteReconciliation.setTargets);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [kind, setKind] = useState<"register" | "specification">("register");
  const [observation, setObservation] = useState<"observed" | "not_observed">(
    "observed",
  );
  if (workspace === null) return <NoWorkspace />;

  async function run(task: () => Promise<unknown>, done?: string) {
    setError(null);
    setNote(null);
    try {
      await task();
      if (done) setNote(done);
    } catch (cause) {
      setError(errorText(cause));
    }
  }

  async function onRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const equipmentId = String(values.get("equipment") || "");
    const valueType = String(values.get("valueType") || "text") as
      "text" | "number" | "boolean" | "date";
    const raw = String(values.get("value") || "");
    let observedValue: string | number | boolean | undefined;
    if (observation === "observed") {
      if (valueType === "number") observedValue = Number(raw);
      else if (valueType === "boolean")
        observedValue = raw.trim().toLowerCase() === "true";
      else observedValue = raw;
      if (valueType === "date") observedValue = raw.trim();
      if (valueType === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
        setError("Enter a date as YYYY-MM-DD.");
        return;
      }
      if (valueType === "number" && !Number.isFinite(observedValue)) {
        setError("Enter a valid number.");
        return;
      }
    }
    await run(async () => {
      await record({
        firmId: workspace.firmId,
        visitId,
        projectEquipmentId: (equipmentId || undefined) as
          Id<"projectEquipment"> | undefined,
        locationLabel: String(values.get("location") || "") || undefined,
        kind,
        field: String(values.get("field") || ""),
        observation,
        observedValue,
        valueType:
          observation === "observed"
            ? kind === "register"
              ? "text"
              : valueType
            : undefined,
        unit: String(values.get("unit") || "") || undefined,
        note: String(values.get("note") || ""),
        evidenceIds: values.getAll("evidence") as Id<"evidence">[],
        idempotencyKey: newKey(),
      });
      form.reset();
    }, "Observation recorded. Nothing in the project record has changed.");
  }

  const uploaded = (evidence ?? []).filter((item) => item.status !== "pending");
  return (
    <WorkspaceShell
      active="projects"
      crumbs={[
        { label: "Projects", href: "/projects" },
        { label: "Evidence review", href: `/visits/${visitId}/review` },
        { label: "Reconcile" },
      ]}
    >
      <div className="max-w-5xl">
        <PageHeading
          description="Record what you saw against the project record. A difference never edits the record: it is sent to change review, where a named project reviewer decides."
          eyebrow={data?.visitTitle}
          title="Site reconciliation"
        />
        {data === undefined ? (
          <p className="mt-6 text-sm text-muted-foreground" role="status">
            Loading visit…
          </p>
        ) : (
          <>
            <p className="mt-4 rounded-xl border border-border p-3 text-sm text-muted-foreground">
              {data.notice}
            </p>

            <section
              aria-label="Equipment to check"
              className="mt-6 rounded-2xl border border-border bg-card p-5"
            >
              <EquipmentChecklist
                equipment={data.equipment}
                onChange={(equipmentIds) =>
                  run(() =>
                    setTargets({
                      firmId: workspace!.firmId,
                      visitId,
                      equipmentIds,
                    }),
                  )
                }
                targets={data.targets}
              />
            </section>

            <section
              aria-label="Record an observation"
              className="mt-6 rounded-2xl border border-border bg-card p-5"
            >
              <h2 className="text-[15px] font-semibold">
                Record an observation
              </h2>
              <form
                className="mt-3 grid gap-3 sm:grid-cols-2"
                onSubmit={onRecord}
              >
                <label className="text-xs font-medium">
                  Project equipment
                  <select className={inputClass} name="equipment">
                    <option value="">Not sure which one yet</option>
                    {data.equipment.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.label}
                        {data.targets.includes(item._id) ? " (planned)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-medium">
                  Where you were (if equipment unknown)
                  <input
                    className={inputClass}
                    maxLength={200}
                    name="location"
                  />
                </label>
                <label className="text-xs font-medium">
                  What kind of value
                  <select
                    className={inputClass}
                    onChange={(e) =>
                      setKind(e.target.value as "register" | "specification")
                    }
                    value={kind}
                  >
                    <option value="register">
                      Register detail (room, system…)
                    </option>
                    <option value="specification">Specification value</option>
                  </select>
                </label>
                {kind === "register" ? (
                  <label className="text-xs font-medium">
                    Field
                    <select className={inputClass} name="field">
                      {Object.entries(REGISTER_FIELD_LABELS).map(
                        ([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ),
                      )}
                    </select>
                  </label>
                ) : (
                  <label className="text-xs font-medium">
                    Specification name
                    <input
                      className={inputClass}
                      maxLength={100}
                      name="field"
                      required
                    />
                  </label>
                )}
                <fieldset className="text-xs font-medium sm:col-span-2">
                  <legend>What you saw</legend>
                  <label className="mr-4">
                    <input
                      checked={observation === "observed"}
                      onChange={() => setObservation("observed")}
                      type="radio"
                    />{" "}
                    A value
                  </label>
                  <label>
                    <input
                      checked={observation === "not_observed"}
                      onChange={() => setObservation("not_observed")}
                      type="radio"
                    />{" "}
                    Not observed (couldn’t see or reach it)
                  </label>
                </fieldset>
                {observation === "observed" ? (
                  <>
                    <label className="text-xs font-medium">
                      Observed value
                      <input className={inputClass} name="value" required />
                    </label>
                    {kind === "specification" ? (
                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-xs font-medium">
                          Type
                          <select className={inputClass} name="valueType">
                            <option value="text">Text</option>
                            <option value="number">Number</option>
                            <option value="boolean">Yes / no</option>
                            <option value="date">Date</option>
                          </select>
                        </label>
                        <label className="text-xs font-medium">
                          Units
                          <input className={inputClass} name="unit" />
                        </label>
                      </div>
                    ) : null}
                  </>
                ) : null}
                <label className="text-xs font-medium sm:col-span-2">
                  Note
                  <input
                    className={inputClass}
                    maxLength={500}
                    name="note"
                    required
                  />
                </label>
                <fieldset className="text-xs font-medium sm:col-span-2">
                  <legend>Evidence (uploaded files only)</legend>
                  {uploaded.length === 0 ? (
                    <p className="text-muted-foreground">
                      No uploaded evidence yet.{" "}
                      <Link
                        className="text-primary underline"
                        href={`/visits/${visitId}/review`}
                      >
                        Upload evidence
                      </Link>
                    </p>
                  ) : (
                    uploaded.map((item) => (
                      <label className="mr-4 inline-flex gap-1" key={item._id}>
                        <input
                          name="evidence"
                          type="checkbox"
                          value={item._id}
                        />
                        {item.sourceName}
                      </label>
                    ))
                  )}
                </fieldset>
                <div className="sm:col-span-2">
                  <Button type="submit">Record observation</Button>
                </div>
              </form>
              {error ? (
                <p className="mt-3 text-sm text-destructive" role="alert">
                  {error}
                </p>
              ) : null}
              {note ? (
                <p className="mt-3 text-sm text-primary" role="status">
                  {note}
                </p>
              ) : null}
            </section>

            <section aria-label="Observations" className="mt-6">
              <h2 className="text-[15px] font-semibold">
                Observations ({data.discrepancies.length})
              </h2>
              {data.discrepancies.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
                  Nothing recorded for this visit yet.
                </p>
              ) : (
                <ul className="mt-3 grid gap-3">
                  {data.discrepancies.map((item) => (
                    <li
                      className="rounded-2xl border border-border bg-card p-4 text-sm"
                      key={item._id}
                    >
                      <p className="font-medium">
                        {item.equipmentLabel ??
                          `Unknown location: ${item.locationLabel}`}{" "}
                        ·{" "}
                        {item.kind === "register"
                          ? (REGISTER_FIELD_LABELS[item.field] ?? item.field)
                          : item.field}{" "}
                        · {statusLabels[item.status]}
                      </p>
                      <p>
                        {item.observation === "not_observed"
                          ? "Not observed"
                          : `Seen: ${String(item.observedValue)}${item.unit ? ` ${item.unit}` : ""}`}
                        {" · "}Project value when recorded:{" "}
                        {item.snapshot.projectValue === undefined
                          ? "not set"
                          : String(item.snapshot.projectValue)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.note} · {item.recordedByLabel} ·{" "}
                        {formatDateTime(item.recordedAt)}
                        {item.snapshot.evidenceNames.length
                          ? ` · Evidence: ${item.snapshot.evidenceNames.join(", ")}`
                          : ""}
                      </p>
                      {item.projectMoved ? (
                        <p className="text-xs text-amber-700 dark:text-amber-400">
                          The project value has since changed
                          {item.projectValueNow === undefined
                            ? ""
                            : ` to ${String(item.projectValueNow)}`}
                          .
                        </p>
                      ) : null}
                      {item.proposalStatus ? (
                        <p className="text-xs">
                          Change proposal: {item.proposalStatus}.{" "}
                          <Link
                            className="text-primary underline"
                            href={`/projects/${data.projectId}/changes`}
                          >
                            Open change review
                          </Link>
                        </p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-end gap-2">
                        {item.status === "open" ? (
                          <Button
                            onClick={() =>
                              run(
                                () =>
                                  propose({
                                    firmId: workspace!.firmId,
                                    visitId,
                                    discrepancyId: item._id,
                                  }),
                                "Sent to change review. The project record is unchanged until a reviewer approves.",
                              )
                            }
                            size="sm"
                            type="button"
                          >
                            Send to change review
                          </Button>
                        ) : null}
                        {item.status === "unresolved" ? (
                          <label className="text-xs font-medium">
                            Match to project equipment
                            <select
                              className={inputClass}
                              defaultValue=""
                              onChange={(event) => {
                                if (event.target.value)
                                  void run(() =>
                                    resolve({
                                      firmId: workspace!.firmId,
                                      visitId,
                                      discrepancyId: item._id,
                                      projectEquipmentId: event.target
                                        .value as Id<"projectEquipment">,
                                    }),
                                  );
                              }}
                            >
                              <option value="">Choose…</option>
                              {data.equipment.map((equipment) => (
                                <option
                                  key={equipment._id}
                                  value={equipment._id}
                                >
                                  {equipment.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        ) : null}
                        {item.status === "open" ||
                        item.status === "unresolved" ||
                        item.status === "noted" ? (
                          <Button
                            onClick={() => {
                              const reason = window.prompt(
                                "Why dismiss this observation?",
                              );
                              if (reason)
                                void run(() =>
                                  dismiss({
                                    firmId: workspace!.firmId,
                                    visitId,
                                    discrepancyId: item._id,
                                    reason,
                                  }),
                                );
                            }}
                            size="sm"
                            type="button"
                            variant="ghost"
                          >
                            Dismiss
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}

type ChecklistItem = {
  _id: string;
  label: string;
  room?: string;
  system?: string;
};

/**
 * Equipment to check on a visit, grouped by room, with a filter and a
 * select-all per room so a long list never has to be ticked one by one.
 */
function EquipmentChecklist<T extends ChecklistItem>({
  equipment,
  targets,
  onChange,
}: {
  equipment: T[];
  targets: T["_id"][];
  onChange: (ids: T["_id"][]) => void;
}) {
  const [filter, setFilter] = useState("");
  const query = filter.trim().toLowerCase();
  const visible = query
    ? equipment.filter((item) =>
        [item.label, item.room, item.system]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query),
      )
    : equipment;
  const groups = new Map<string, T[]>();
  for (const item of visible) {
    const key = item.room || "No room";
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const chosen = new Set<string>(targets);
  const setMany = (ids: T["_id"][], on: boolean) =>
    onChange(
      on
        ? [...targets, ...ids.filter((id) => !chosen.has(id))]
        : targets.filter((id) => !ids.includes(id)),
    );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold">
          Project equipment to check on this visit ({targets.length} of{" "}
          {equipment.length})
        </h2>
        <input
          aria-label="Filter equipment"
          className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm sm:w-64"
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter by tag, room or system"
          type="search"
          value={filter}
        />
      </div>
      {visible.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          No equipment matches “{filter}”.
        </p>
      ) : null}
      <div className="mt-3 grid gap-4">
        {[...groups].map(([room, items]) => {
          const ids = items.map((item) => item._id);
          const all = ids.every((id) => chosen.has(id));
          return (
            <fieldset key={room}>
              <legend className="flex w-full items-center justify-between gap-3 border-b border-border pb-1.5 text-[13px] font-semibold">
                <span>
                  {room}{" "}
                  <span className="font-normal text-muted-foreground">
                    ({ids.filter((id) => chosen.has(id)).length} of {ids.length}
                    )
                  </span>
                </span>
                <button
                  className="text-[13px] font-medium text-primary hover:underline"
                  onClick={() => setMany(ids, !all)}
                  type="button"
                >
                  {all ? "Clear all" : `Select all in ${room}`}
                </button>
              </legend>
              <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                {items.map((item) => (
                  <li key={item._id}>
                    <label className="flex min-h-8 items-center gap-2">
                      <input
                        checked={chosen.has(item._id)}
                        onChange={(event) =>
                          setMany([item._id], event.target.checked)
                        }
                        type="checkbox"
                      />
                      {item.label}
                      <span className="text-xs text-muted-foreground">
                        {item.system}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          );
        })}
      </div>
    </>
  );
}
