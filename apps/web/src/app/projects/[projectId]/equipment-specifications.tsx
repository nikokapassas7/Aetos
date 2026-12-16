"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import {
  changeErrorMessage,
  newKey,
  parseValue,
  useSpecVocabulary,
} from "./changes/change-review";
import { formatDateTime } from "@/lib/format";

type Scope = {
  firmId: Id<"firms">;
  projectId: Id<"projects">;
  equipmentId: Id<"projectEquipment">;
};
type Specification = FunctionReturnType<
  typeof api.projectSpecifications.get
>["revisions"][number];
const inputClass =
  "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal";
function message(error: unknown) {
  const value = error instanceof Error ? error.message : "";
  if (value.includes("CONFLICT"))
    return "The approved value changed. Review the latest value before trying again.";
  if (value.includes("SOURCE_METADATA_REQUIRED"))
    return "Approval requires a source revision, date, and page or row citation. Add a complete source and a new proposed value.";
  if (value.includes("SOURCE_NOT_VERIFIED"))
    return "A reviewer must check the cited source and mark it available before approval.";
  if (value.includes("SOURCE_REQUIRED"))
    return "This value needs a cited source before approval. Add a new source-linked proposal.";
  if (value.includes("FORBIDDEN"))
    return "Your account cannot perform this action for this project.";
  if (value.includes("UNIT_REQUIRED"))
    return "Enter units for the numeric value (use ‘count’ for a quantity).";
  if (value.includes("ALREADY_REVIEWED"))
    return "This revision has already been approved. Create a new proposal to change it.";
  if (value.includes("INVALID_SOURCE_URL"))
    return "Use a complete http or https source link without login credentials.";
  if (value.includes("RECORD_LIMIT_REACHED"))
    return "This pilot supports up to 200 sources per project and 200 revisions per equipment record.";
  return "Couldn’t save this change. Check the details and try again.";
}
export function EquipmentSpecifications(scope: Scope) {
  const data = useQuery(api.projectSpecifications.get, scope);
  const addSource = useMutation(api.projectSpecifications.addSource);
  const checkSource = useMutation(api.projectSpecifications.checkSource);
  const propose = useMutation(api.projectChanges.propose);
  const approve = useMutation(api.projectSpecifications.approve);
  const changes = useQuery(api.projectChanges.queue, scope);
  const [proposalKey, setProposalKey] = useState(newKey);
  const vocabulary = useSpecVocabulary(scope);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  async function run(task: () => Promise<unknown>, successText: string) {
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await task();
      setSuccess(successText);
      return true;
    } catch (cause) {
      setError(message(cause));
      return false;
    } finally {
      setBusy(false);
    }
  }
  if (!data)
    return (
      <p role="status" className="mt-4 text-sm">
        Loading specifications and sources…
      </p>
    );
  async function saveSource(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const field = (name: string) =>
      String(values.get(name) || "").trim() || undefined;
    if (
      await run(
        () =>
          addSource({
            firmId: scope.firmId,
            projectId: scope.projectId,
            title: field("title") || "",
            revision: field("sourceRevision"),
            sourceDate: field("sourceDate"),
            citation: field("citation"),
            url: field("url"),
          }),
        "Source reference saved as unverified.",
      )
    )
      form.reset();
  }
  async function saveProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const kind = String(values.get("valueType")) as
      "text" | "number" | "boolean" | "date";
    const parsed = parseValue(kind, String(values.get("value") || ""));
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await propose({
        ...scope,
        kind: "specification",
        field: String(values.get("field") || ""),
        value: parsed.value,
        valueType: kind,
        unit: String(values.get("unit") || "") || undefined,
        sourceId: (String(values.get("sourceId") || "") || undefined) as
          Id<"projectSources"> | undefined,
        reason: String(values.get("reason") || ""),
        idempotencyKey: proposalKey,
      });
      setSuccess(
        "Proposal sent to change review. The current approved value is unchanged.",
      );
      form.reset();
      setProposalKey(newKey());
    } catch (cause) {
      setError(changeErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  const openProposals =
    changes?.proposals.filter(
      (p) =>
        p.kind === "specification" &&
        (p.status === "pending" || p.status === "returned"),
    ) ?? [];
  const drafts = data.revisions.filter(
    (item) => !item.approval && item.status !== "current",
  );
  return (
    <section className="mt-5 space-y-6" aria-label="Equipment specifications">
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      ) : null}
      {success ? (
        <p
          role="status"
          className="rounded-lg border border-primary/25 bg-primary/10 px-3 py-2 text-sm text-primary"
        >
          {success}
        </p>
      ) : null}
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[15px] font-semibold">Current values</h3>
          <p className="text-xs text-muted-foreground">
            Approved by a named project reviewer
          </p>
        </div>
        {data.current.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">
            No approved values yet. Propose the first values below, citing the
            schedule or submittal they come from.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border/70 overflow-hidden rounded-xl border border-border">
            {data.current.map((item) => (
              <li key={item._id}>
                <ValueRow item={item} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {openProposals.length ? (
        <div>
          <h3 className="text-[15px] font-semibold">
            Waiting for review ({openProposals.length})
          </h3>
          <ul className="mt-3 space-y-2">
            {openProposals.map((p) => (
              <li
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-primary/40 bg-primary/[0.04] px-4 py-3 text-sm"
                key={p._id}
              >
                <span>
                  <span className="font-medium">{fieldLabel(p.field)}</span>{" "}
                  <span className="readout">
                    {p.current.value === undefined
                      ? "—"
                      : `${String(p.current.value)}${p.current.unit ? ` ${p.current.unit}` : ""}`}
                    {" → "}
                    <strong>
                      {String(p.value)}
                      {p.unit ? ` ${p.unit}` : ""}
                    </strong>
                  </span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {p.status === "returned"
                    ? "Returned to proposer"
                    : p.stale
                      ? "Out of date: needs updating"
                      : "Awaiting a reviewer"}
                </span>
              </li>
            ))}
          </ul>
          <Link
            className="mt-2 inline-block text-[13px] font-medium text-primary hover:underline"
            href={`/projects/${scope.projectId}/changes`}
          >
            Open change review →
          </Link>
        </div>
      ) : null}
      <details
        className="group rounded-xl border border-border p-4"
        open={data.current.length === 0}
      >
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="grid size-5 place-items-center rounded-md bg-primary/10 text-primary"
            >
              +
            </span>
            Propose a change
          </span>
          <span className="text-xs font-normal text-muted-foreground group-open:hidden">
            Goes to change review; the current value stays until approved
          </span>
        </summary>
        <form
          onSubmit={saveProposal}
          className="mt-4 grid gap-3 sm:grid-cols-2"
        >
          <Field
            label="Specification name"
            list="spec-field-options"
            name="field"
            onInput={vocabulary.onFieldInput}
            required
            maxLength={100}
          />
          {vocabulary.lists}
          <label className="text-sm font-medium">
            Value type
            <select name="valueType" className={inputClass}>
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="boolean">Yes / no (true / false)</option>
              <option value="date">Date (YYYY-MM-DD)</option>
            </select>
          </label>
          <Field
            label="Specification value"
            list="spec-value-options"
            name="value"
            required
            maxLength={2000}
          />
          <Field
            label="Units (required for numbers)"
            name="unit"
            maxLength={40}
          />
          <label className="text-sm font-medium">
            Cited source
            <select name="sourceId" className={inputClass} required>
              <option value="">Choose a project source…</option>
              {data.sources.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.title} · {s.revision || "no revision"} · {s.status}
                </option>
              ))}
            </select>
          </label>
          <Field
            label="Reason for this value"
            name="reason"
            required
            maxLength={500}
          />
          <Button disabled={busy} type="submit">
            Send for review
          </Button>
        </form>
      </details>
      <details className="rounded-xl border border-border p-4">
        <summary className="cursor-pointer text-sm font-semibold">
          Project source references ({data.sources.length})
        </summary>
        <p className="mt-3 text-sm text-muted-foreground">
          A citation records where a value came from. Links open in the source
          system, which controls its own access. Checking a source is a human
          action; this workspace does not monitor links or infer freshness.
        </p>
        {data.sources.map((source) => (
          <div
            key={source._id}
            className="mt-4 border-t border-border pt-3 text-sm"
          >
            <p className="font-semibold">
              {source.title} · {source.revision || "Revision not recorded"}
            </p>
            <p>
              {source.sourceDate || "Date not recorded"} ·{" "}
              {source.citation || "Citation not recorded"}
            </p>
            {source.url ? (
              <a
                className="text-primary underline"
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open source in its system
              </a>
            ) : (
              <p className="text-muted-foreground">
                Manual citation · no source link
              </p>
            )}
            <p className="mt-2">
              Source status: <strong>{source.status}</strong>
            </p>
            <p className="text-xs text-muted-foreground">
              {source.check
                ? `Last human check: ${formatDateTime(source.check.checkedAt)} · ${source.check.actorLabel || "Project member"} · ${source.check.reason}`
                : "No human source check recorded."}
            </p>
            <form
              className="mt-3 space-y-2"
              onSubmit={async (event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const values = new FormData(form);
                if (
                  await run(
                    () =>
                      checkSource({
                        firmId: scope.firmId,
                        projectId: scope.projectId,
                        sourceId: source._id,
                        status: String(values.get("status")) as
                          | "available"
                          | "unverified"
                          | "missing"
                          | "inaccessible"
                          | "superseded",
                        reason: String(values.get("checkReason") || ""),
                      }),
                    "Source check recorded; prior checks are preserved.",
                  )
                )
                  form.reset();
              }}
            >
              <label className="block">
                Source check for {source.title}
                <select
                  name="status"
                  className={inputClass}
                  defaultValue="unverified"
                >
                  <option value="unverified">Unverified</option>
                  {data.canReview ? (
                    <option value="available">
                      I checked the source: available
                    </option>
                  ) : null}
                  <option value="missing">Missing</option>
                  <option value="inaccessible">Inaccessible</option>
                  <option value="superseded">Superseded</option>
                </select>
              </label>
              <label className="block">
                Check reason
                <input
                  className={inputClass}
                  name="checkReason"
                  required
                  maxLength={500}
                />
              </label>
              <Button type="submit" disabled={busy}>
                Record source check
              </Button>
            </form>
          </div>
        ))}
        <form
          onSubmit={saveSource}
          className="mt-5 grid gap-3 border-t border-border pt-4"
        >
          <h5 className="font-semibold">Add a source reference</h5>
          <Field label="Source title" name="title" required maxLength={200} />
          <Field
            label="Source revision"
            name="sourceRevision"
            maxLength={100}
          />
          <Field label="Source date" name="sourceDate" type="date" />
          <Field
            label="Page / row / region citation"
            name="citation"
            maxLength={500}
          />
          <Field
            label="Source link (optional)"
            name="url"
            type="url"
            maxLength={2000}
          />
          <p className="text-xs text-muted-foreground">
            Source metadata is preserved. A corrected revision needs a new
            source reference. Approval requires revision, date, citation, and an
            available source checked by a reviewer.
          </p>
          <Button disabled={busy} type="submit">
            Save source reference
          </Button>
        </form>
      </details>
      <details
        className="rounded-xl border border-border p-4"
        open={drafts.length > 0 && data.canReview}
      >
        <summary className="cursor-pointer text-sm font-semibold">
          {drafts.length
            ? `History and ${drafts.length} unapproved ${drafts.length === 1 ? "draft" : "drafts"}`
            : `History (${data.revisions.length})`}
        </summary>
        {data.revisions.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No revisions yet.
          </p>
        ) : (
          data.revisions.map((item) => (
            <div key={item._id}>
              <ValueCard item={item} />
              {data.canReview && !item.approval ? (
                <form
                  className="mt-2 space-y-2 rounded-lg border border-border p-3"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const form = event.currentTarget;
                    const values = new FormData(form);
                    const current = data.current.find(
                      (r) => r.field === item.field,
                    );
                    await run(
                      () =>
                        approve({
                          ...scope,
                          revisionId: item._id,
                          expectedApprovalId: current?.approval?._id,
                          reason: String(values.get("reviewReason") || ""),
                        }),
                      "Value approved. Previous approved revisions remain in history.",
                    );
                  }}
                >
                  <label className="block text-sm">
                    Review reason for {item.field}
                    <input
                      name="reviewReason"
                      required
                      maxLength={500}
                      className={inputClass}
                    />
                  </label>
                  <label className="flex gap-2 text-sm">
                    <input type="checkbox" required />I reviewed this value, its
                    units, source revision and citation, and any conflicting
                    selection.
                  </label>
                  <Button disabled={busy} type="submit">
                    Approve this revision
                  </Button>
                </form>
              ) : null}
            </div>
          ))
        )}
      </details>
    </section>
  );
}
function Field({
  label,
  name,
  type = "text",
  required = false,
  maxLength,
  list,
  onInput,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  maxLength?: number;
  list?: string;
  onInput?: (event: FormEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="text-sm font-medium">
      {label}
      <input
        className={inputClass}
        name={name}
        type={type}
        required={required}
        maxLength={maxLength}
        list={list}
        onInput={onInput}
      />
    </label>
  );
}
/** "cooling capacity" → "Cooling capacity" for display; the stored name is kept. */
export function fieldLabel(field: string) {
  if (!field) return field;
  const short = field.length <= 4 ? field.toUpperCase() : field;
  return short.charAt(0).toUpperCase() + short.slice(1);
}

function ValueRow({ item }: { item: Specification }) {
  const sourceLine = item.source
    ? `${item.source.revision || "No revision"} · ${item.source.title}`
    : "No cited source";
  return (
    <details className="group">
      <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 px-4 py-3 hover:bg-secondary/50 sm:grid-cols-[10rem_8rem_minmax(0,1fr)_auto]">
        <span className="text-[13px] text-muted-foreground">
          {fieldLabel(item.field)}
        </span>
        <span className="readout text-sm font-medium sm:order-none">
          {String(item.value)}
          {item.unit ? ` ${item.unit}` : ""}
        </span>
        <span className="col-span-2 truncate text-xs text-muted-foreground sm:col-span-1">
          {sourceLine}
        </span>
        {/* Only values that need attention get a badge; current is the norm. */}
        {item.sourceNeedsReview ? (
          <span className="hidden rounded-full border border-warning/50 px-2 py-0.5 text-xs text-warning sm:inline">
            Source check
          </span>
        ) : (
          <span className="hidden sm:inline" />
        )}
      </summary>
      <div className="px-4 pb-4">
        <ValueCard item={item} />
      </div>
    </details>
  );
}

function ValueCard({ item }: { item: Specification }) {
  return (
    <article className="mt-3 rounded-lg border border-border bg-background p-4 text-[13px] leading-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>
          {fieldLabel(item.field)}: {String(item.value)}
          {item.unit ? ` ${item.unit}` : ""}
        </strong>
        <span className="rounded-full border border-border px-2 py-1 text-xs">
          {item.status === "current" ? "Current · approved" : item.status}
        </span>
      </div>
      <p className="mt-2">
        {item.source
          ? `${item.source.title} · Revision ${item.source.revision || "not recorded"} · ${item.source.sourceDate || "date not recorded"} · ${item.source.citation || "citation not recorded"}`
          : "No cited source · unverified"}
      </p>
      {item.source?.url ? (
        <a
          className="text-primary underline"
          href={item.source.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open cited source
        </a>
      ) : null}
      <p className="mt-2">
        Source: {item.source?.status || "missing"}
        {item.sourceNeedsReview
          ? " · needs review; availability is not verified"
          : " · human checked; not automatically monitored"}
      </p>
      <p className="text-xs text-muted-foreground">
        Last source check:{" "}
        {item.source?.check
          ? formatDateTime(item.source.check.checkedAt)
          : "Never"}
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        Proposed by {item.createdByLabel || "Project member"} ·{" "}
        {formatDateTime(item.createdAt)} · {item.reason}
      </p>
      {item.approval ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Approved by {item.approval.reviewedByLabel || "Authorized reviewer"} ·{" "}
          {formatDateTime(item.approval.reviewedAt)} · {item.approval.reason}
        </p>
      ) : null}
      <details className="mt-2 text-xs text-muted-foreground">
        <summary className="cursor-pointer">Audit attribution</summary>
        <p>Proposer account: {item.createdBy}</p>
        {item.approval ? (
          <p>Reviewer account: {item.approval.reviewedBy}</p>
        ) : null}
        <p>Revision record: {item._id}</p>
      </details>
    </article>
  );
}
