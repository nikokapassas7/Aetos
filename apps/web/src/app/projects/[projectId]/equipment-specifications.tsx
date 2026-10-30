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
} from "./changes/change-review";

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
      "text" | "number" | "boolean";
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
  return (
    <section
      className="mt-5 space-y-6 border-t border-border pt-5"
      aria-label="Equipment specifications"
    >
      <div>
        <h4 className="text-lg font-semibold">Specifications & sources</h4>
        <p className="mt-1 text-sm text-muted-foreground">
          Current means explicitly approved by a named project reviewer.
          Proposals never replace an approved value automatically.
        </p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="text-sm text-primary">
          {success}
        </p>
      ) : null}
      <div>
        <h5 className="font-semibold">Current approved values</h5>
        {data.current.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No approved specifications yet.
          </p>
        ) : (
          data.current.map((item) => <ValueCard key={item._id} item={item} />)
        )}
      </div>
      <details className="rounded-lg border border-border p-4">
        <summary className="cursor-pointer font-semibold">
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
                ? `Last human check: ${new Date(source.check.checkedAt).toLocaleString()} · ${source.check.actorLabel || "Project member"} · ${source.check.reason}`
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
      <div>
        <h5 className="font-semibold">
          Proposed changes awaiting review ({openProposals.length})
        </h5>
        {openProposals.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No open proposals for this equipment.
          </p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm">
            {openProposals.map((p) => (
              <li key={p._id}>
                {p.field}: {String(p.value)}
                {p.unit ? ` ${p.unit}` : ""} ·{" "}
                {p.status === "returned"
                  ? "returned to proposer"
                  : p.stale
                    ? "conflict, needs updating"
                    : "awaiting review"}{" "}
                · replaces{" "}
                {p.current.value === undefined
                  ? "no approved value"
                  : `${String(p.current.value)}${p.current.unit ? ` ${p.current.unit}` : ""}`}
              </li>
            ))}
          </ul>
        )}
        <Link
          className="mt-2 inline-block text-sm text-primary underline"
          href={`/projects/${scope.projectId}/changes`}
        >
          Open change review
        </Link>
      </div>
      <details className="rounded-lg border border-border p-4">
        <summary className="cursor-pointer font-semibold">
          Propose a specification value
        </summary>
        <form
          onSubmit={saveProposal}
          className="grid gap-3 rounded-lg border border-border p-4"
        >
          <Field
            label="Specification name"
            name="field"
            required
            maxLength={100}
          />
          <label className="text-sm font-medium">
            Value type
            <select name="valueType" className={inputClass}>
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="boolean">Boolean (true / false)</option>
            </select>
          </label>
          <Field
            label="Specification value"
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
      <div>
        <h5 className="font-semibold">Revision history & earlier drafts</h5>
        {data.revisions.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No specification revisions yet.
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
      </div>
    </section>
  );
}
function Field({
  label,
  name,
  type = "text",
  required = false,
  maxLength,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  maxLength?: number;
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
      />
    </label>
  );
}
function ValueCard({ item }: { item: Specification }) {
  return (
    <article className="mt-3 rounded-lg border border-border bg-background p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>
          {item.field}: {String(item.value)}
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
          ? new Date(item.source.check.checkedAt).toLocaleString()
          : "Never"}
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        Proposed by {item.createdByLabel || "Project member"} ·{" "}
        {new Date(item.createdAt).toLocaleString()} · {item.reason}
      </p>
      {item.approval ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Approved by {item.approval.reviewedByLabel || "Authorized reviewer"} ·{" "}
          {new Date(item.approval.reviewedAt).toLocaleString()} ·{" "}
          {item.approval.reason}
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
