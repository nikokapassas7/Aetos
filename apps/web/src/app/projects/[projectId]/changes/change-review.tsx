"use client";

import { cn, revLabel } from "@/lib/utils";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { Check } from "lucide-react";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  CONFIRM_HOLD_MS,
  collapseAway,
  morphHeight,
} from "@/components/ui/motion";
import { roleLabels } from "@/components/workspace-shell";
import { ImpactPanel } from "./impact-panel";
import { ProjectPage, secondaryLink } from "../project-page";
import { formatDateTime } from "@/lib/format";

type Scope = { firmId: Id<"firms">; projectId: Id<"projects"> };
type Queue = FunctionReturnType<typeof api.projectChanges.queue>;
type Proposal = Queue["proposals"][number];
type Value = string | number | boolean;
type ValueType = "text" | "number" | "boolean" | "date";

const inputClass =
  "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal";

export const REGISTER_FIELD_LABELS: Record<string, string> = {
  equipmentTag: "Equipment tag",
  discipline: "Discipline",
  equipmentType: "Equipment type",
  description: "Description",
  buildingArea: "Building / area",
  room: "Room",
  system: "System",
  location: "Location notes",
};

const statusLabels: Record<Proposal["status"], string> = {
  pending: "Awaiting review",
  returned: "Returned to proposer",
  approved: "Approved",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

const eventLabels: Record<Proposal["events"][number]["action"], string> = {
  proposed: "Proposed",
  resubmitted: "Resubmitted",
  returned: "Returned",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
  approved: "Approved",
  edited_and_approved: "Edited and approved",
};

export function changeErrorMessage(cause: unknown) {
  const value = cause instanceof Error ? cause.message : "";
  if (value.includes("CONFLICT"))
    return "The record changed since this proposal was made. The proposer needs to bring it up to date before it can be approved.";
  if (value.includes("NOT_PENDING"))
    return "This proposal is no longer awaiting review. The list has been refreshed.";
  if (value.includes("SOURCE_REQUIRED"))
    return "Cite a project source for this change.";
  if (value.includes("SOURCE_METADATA_REQUIRED"))
    return "Approval needs a source with revision, date and page or row citation.";
  if (value.includes("APPROVER_ROLE"))
    return "An Engineer / Designer’s change needs approval from a Lead Engineer, Segment Lead or Enterprise reviewer.";
  if (value.includes("SOURCE_NOT_VERIFIED"))
    return "A reviewer must check the cited source and mark it available before approval. Open the item on the Equipment tab and record the check under Project source references.";
  if (value.includes("NO_CHANGE"))
    return "That is already the current value, so there is nothing to review.";
  if (value.includes("UNIT_REQUIRED"))
    return "Enter units for the numeric value (use ‘count’ for a quantity).";
  if (value.includes("INVALID_VALUE_TYPE") || value.includes("INVALID_FIELD"))
    return "Check the value. It must match its type and length limit.";
  if (value.includes("INVALID_DETAILS"))
    return "Fill in the reason (up to 500 characters).";
  if (value.includes("RECORD_LIMIT_REACHED"))
    return "This pilot supports up to 200 proposals per equipment record.";
  if (value.includes("FORBIDDEN"))
    return "Your account cannot perform this action for this project.";
  return "Couldn’t save this. Check the details and try again.";
}

export function parseValue(
  valueType: ValueType,
  raw: string,
): { value: Value } | { error: string } {
  if (valueType === "boolean") {
    if (!["true", "false"].includes(raw.trim().toLowerCase()))
      return { error: "For a yes/no value, enter true or false." };
    return { value: raw.trim().toLowerCase() === "true" };
  }
  if (valueType === "number") {
    if (!raw.trim() || !Number.isFinite(Number(raw)))
      return { error: "Enter a valid number." };
    return { value: Number(raw) };
  }
  if (valueType === "date") {
    const day = raw.trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
    const date = match ? new Date(`${day}T00:00:00Z`) : undefined;
    if (
      !date ||
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== day
    )
      return { error: "Enter a date as YYYY-MM-DD, for example 2026-11-20." };
    return { value: day };
  }
  return { value: raw };
}

/**
 * Suggests field names and values already used in this project. Typing a
 * known field name also fills in its usual value type and units.
 */
export function useSpecVocabulary(scope: {
  firmId: Id<"firms">;
  projectId: Id<"projects">;
}) {
  const vocabulary = useQuery(api.projectSpecifications.vocabulary, {
    firmId: scope.firmId,
    projectId: scope.projectId,
  });
  const [field, setField] = useState("");
  const entry = vocabulary?.find(
    (item) => item.field === field.trim().toLowerCase(),
  );
  function onFieldInput(event: FormEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    setField(input.value);
    const match = vocabulary?.find(
      (item) => item.field === input.value.trim().toLowerCase(),
    );
    const form = input.form;
    if (!match || !form) return;
    const type = form.elements.namedItem("valueType");
    if (type instanceof HTMLSelectElement) type.value = match.valueType;
    const unit = form.elements.namedItem("unit");
    if (unit instanceof HTMLInputElement && !unit.value && match.unit)
      unit.value = match.unit;
  }
  const lists = (
    <>
      <datalist id="spec-field-options">
        {(vocabulary ?? []).map((item) => (
          <option key={item.field} value={item.field} />
        ))}
      </datalist>
      <datalist id="spec-value-options">
        {(entry?.values ?? []).map((value) => (
          <option key={value} value={value} />
        ))}
      </datalist>
    </>
  );
  return { onFieldInput, lists };
}

export function newKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function show(value: Value | undefined, unit?: string) {
  if (value === undefined || value === "") return "Not set";
  return `${String(value)}${unit ? ` ${unit}` : ""}`;
}

export function fieldLabel(proposal: { kind: string; field: string }) {
  return proposal.kind === "register"
    ? (REGISTER_FIELD_LABELS[proposal.field] ?? proposal.field)
    : proposal.field;
}

function Badge({
  tone,
  children,
}: {
  tone?: "warn" | "bad" | "good";
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs leading-4 font-medium whitespace-nowrap ${
        tone === "bad"
          ? "border-destructive/40 text-destructive"
          : tone === "warn"
            ? "border-amber-500/50 text-amber-700 dark:text-amber-400"
            : tone === "good"
              ? "border-primary/40 text-primary"
              : "border-border text-muted-foreground"
      }`}
    >
      {children}
    </span>
  );
}

export function ChangeReview() {
  return (
    <ProjectPage
      actions={(scope) => (
        <Link
          className={secondaryLink}
          href={`/projects/${scope.projectId}/impact`}
        >
          Deliverable impact
        </Link>
      )}
    >
      {(scope) => <ReviewWorkspace scope={scope} />}
    </ProjectPage>
  );
}

function ReviewWorkspace({ scope }: { scope: Scope }) {
  const queue = useQuery(api.projectChanges.queue, scope);
  const [filter, setFilter] = useState<"open" | "returned" | "decided">("open");
  const [signalLimit, setSignalLimit] = useState(25);
  // One proposal's review form is open at a time; the rest stay compact.
  const [openId, setOpenId] = useState<string | null | undefined>(undefined);
  // A decided card stays where it was, shows its result, then folds away.
  // `index` is where it sat in the list; `text` is set once the save lands.
  const [leaving, setLeaving] = useState<
    Record<string, { proposal: Proposal; index: number; text?: string }>
  >({});
  if (queue === undefined)
    return (
      <p className="mt-8 text-sm text-muted-foreground" role="status">
        Loading proposals…
      </p>
    );
  const groups = {
    open: queue.proposals.filter((p) => p.status === "pending"),
    returned: queue.proposals.filter((p) => p.status === "returned"),
    decided: queue.proposals.filter(
      (p) => p.status !== "pending" && p.status !== "returned",
    ),
  };
  const shown = groups[filter].filter((p) => !leaving[p._id]);
  // While a decided card confirms, the next one waits to open, so only one
  // thing moves at a time.
  const confirming = Object.keys(leaving).length > 0;
  const expandedId =
    openId === undefined ? (confirming ? null : shown[0]?._id) : openId;
  const items: Proposal[] = [...shown];
  for (const entry of Object.values(leaving).sort((a, b) => a.index - b.index))
    items.splice(
      Math.min(entry.index, items.length),
      0,
      // The snapshot from when the decision started, so the card doesn't
      // change under the reviewer while it confirms.
      entry.proposal,
    );
  const focusId = confirming ? undefined : expandedId;
  return (
    <>
      {queue.reviewers.length === 0 ? (
        <p
          className="mt-6 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
          role="status"
        >
          No reviewer is named for this project, so nothing can be approved yet.{" "}
          {queue.canManageReviewers
            ? "Name one under Project reviewers below."
            : "Ask a firm owner or administrator to name one."}
        </p>
      ) : null}
      <section className="mt-6" aria-label="Proposals">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["open", `Awaiting review (${groups.open.length})`],
              ["returned", `Returned (${groups.returned.length})`],
              ["decided", `Decided (${groups.decided.length})`],
            ] as const
          ).map(([key, label]) => (
            <Button
              aria-pressed={filter === key}
              key={key}
              onClick={() => {
                setFilter(key);
                setOpenId(undefined);
              }}
              size="sm"
              type="button"
              variant={filter === key ? "default" : "outline"}
            >
              {label}
            </Button>
          ))}
        </div>
        {items.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
            {filter === "open"
              ? "Nothing is waiting for review."
              : filter === "returned"
                ? "No proposals have been returned."
                : "No decisions yet."}
          </p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {items.map((proposal, index) => (
              <ProposalCard
                canReview={queue.canReview}
                confirmation={leaving[proposal._id]?.text}
                dimmed={
                  items.length > 1 &&
                  focusId !== undefined &&
                  focusId !== proposal._id &&
                  !leaving[proposal._id]
                }
                expanded={
                  expandedId === proposal._id || Boolean(leaving[proposal._id])
                }
                key={proposal._id}
                onDeciding={() =>
                  setLeaving((all) => ({
                    ...all,
                    [proposal._id]: { proposal, index },
                  }))
                }
                onDecided={(text) =>
                  setLeaving((all) => {
                    const entry = all[proposal._id];
                    if (!entry) return all;
                    if (text === null) {
                      const rest = { ...all };
                      delete rest[proposal._id];
                      return rest;
                    }
                    return { ...all, [proposal._id]: { ...entry, text } };
                  })
                }
                onGone={() => {
                  setLeaving((all) => {
                    const rest = { ...all };
                    delete rest[proposal._id];
                    return rest;
                  });
                  setOpenId(undefined);
                }}
                onToggle={() =>
                  setOpenId(expandedId === proposal._id ? null : proposal._id)
                }
                proposal={proposal}
                scope={scope}
                sources={queue.sources}
              />
            ))}
          </ul>
        )}
      </section>
      {queue.signals.length ? (
        <details
          aria-label="Source review signals"
          className="mt-6 rounded-2xl border border-amber-500/40 bg-card p-5"
        >
          <summary className="cursor-pointer text-[15px] font-semibold">
            Approved values to re-check ({queue.signals.length})
          </summary>
          <p className="mt-1 text-xs text-muted-foreground">
            These values cite a source that has a newer revision in this
            project, or that was last checked as superseded, missing or
            inaccessible. The approved value is unchanged. Propose a change if
            the newer source differs.
          </p>
          <ul className="mt-3 divide-y divide-border/70 text-sm">
            {queue.signals.slice(0, signalLimit).map((signal) => (
              <li
                className="py-2.5"
                key={`${signal.equipment?._id}:${signal.field}`}
              >
                <strong>{signal.equipment?.label}</strong> · {signal.field}:{" "}
                {show(signal.value, signal.unit)}
                <p className="text-xs text-muted-foreground">
                  Cites {signal.source.title} · Rev{" "}
                  {signal.source.revision || "not recorded"} (
                  {signal.source.status})
                  {signal.source.newerSource
                    ? ` · Newer: ${revLabel(signal.source.newerSource.revision)}, ${signal.source.newerSource.sourceDate || "undated"}`
                    : ""}
                </p>
              </li>
            ))}
          </ul>
          {queue.signals.length > signalLimit ? (
            <Button
              className="mt-3"
              onClick={() => setSignalLimit((limit) => limit + 25)}
              size="sm"
              type="button"
              variant="outline"
            >
              Show more ({queue.signals.length - signalLimit} more)
            </Button>
          ) : null}
        </details>
      ) : null}
      <ProposeChange queue={queue} scope={scope} />
      <Reviewers queue={queue} scope={scope} />
    </>
  );
}

function Reviewers({ queue, scope }: { queue: Queue; scope: Scope }) {
  const members = useQuery(
    api.firms.listMembers,
    queue.canManageReviewers ? { firmId: scope.firmId } : "skip",
  );
  const setReviewer = useMutation(api.projectChanges.setReviewer);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function update(subject: string, active: boolean) {
    setBusy(true);
    setError(null);
    try {
      await setReviewer({ ...scope, subject, active });
    } catch (cause) {
      setError(changeErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  const named = new Set(queue.reviewers.map((r) => r.subject));
  const candidates =
    members?.members.filter(
      (m) => m.status === "active" && !named.has(m.subject),
    ) ?? [];
  return (
    <section
      aria-label="Project reviewers"
      className="mt-8 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)]"
    >
      <h2 className="text-[15px] font-semibold">Project reviewers</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Only a named reviewer can approve, edit, return or reject a proposal or
        mark a source as checked. Enterprise and the project’s Segment Lead name
        reviewers.
      </p>
      {queue.reviewers.length === 0 ? (
        <p className="mt-3 text-sm text-amber-700 dark:text-amber-400">
          No reviewer is named for this project yet, so nothing can be approved.
        </p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {queue.reviewers.map((reviewer) => (
            <li
              className="flex items-center gap-2 rounded-full border border-border px-3 py-1"
              key={reviewer.subject}
            >
              {reviewer.label}
              {reviewer.subject === queue.viewer ? " (you)" : ""}
              {queue.canManageReviewers ? (
                <button
                  aria-label={`Remove ${reviewer.label} as reviewer`}
                  className="text-action text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"
                  disabled={busy}
                  onClick={() => void update(reviewer.subject, false)}
                  type="button"
                >
                  Remove
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {queue.canManageReviewers ? (
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const subject = String(
              new FormData(event.currentTarget).get("subject") || "",
            );
            if (subject) void update(subject, true);
          }}
        >
          <label className="text-sm font-medium">
            Name a reviewer
            <select className={inputClass} name="subject" disabled={busy}>
              {candidates.map((member) => (
                <option key={member._id} value={member.subject}>
                  {member.name || member.email || member.subject}
                  {member.subject === queue.viewer ? " (you)" : ""} ·{" "}
                  {roleLabels[member.role as keyof typeof roleLabels] ??
                    member.role}
                </option>
              ))}
            </select>
          </label>
          <Button disabled={busy || !candidates.length} type="submit">
            Add reviewer
          </Button>
        </form>
      ) : null}
      {error ? (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}

function ProposeChange({ queue, scope }: { queue: Queue; scope: Scope }) {
  const equipment = useQuery(api.projectRegister.list, scope);
  const propose = useMutation(api.projectChanges.propose);
  const [kind, setKind] = useState<"register" | "specification">("register");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [key, setKey] = useState(newKey);
  const vocabulary = useSpecVocabulary(scope);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const valueType =
      kind === "register"
        ? "text"
        : (String(values.get("valueType")) as ValueType);
    const parsed = parseValue(valueType, String(values.get("value") || ""));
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
        equipmentId: String(
          values.get("equipmentId"),
        ) as Id<"projectEquipment">,
        kind,
        field: String(values.get("field") || ""),
        value: parsed.value,
        valueType,
        unit: String(values.get("unit") || "") || undefined,
        sourceId: (String(values.get("sourceId") || "") || undefined) as
          Id<"projectSources"> | undefined,
        reason: String(values.get("reason") || ""),
        idempotencyKey: key,
      });
      setSuccess("Proposal sent for review. The current value is unchanged.");
      form.reset();
      setKey(newKey());
    } catch (cause) {
      setError(changeErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)]">
      <summary className="cursor-pointer text-[15px] font-semibold">
        Propose a change
      </summary>
      {equipment === undefined ? (
        <p className="mt-3 text-sm text-muted-foreground" role="status">
          Loading equipment…
        </p>
      ) : equipment.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Add equipment to the register first.
        </p>
      ) : (
        <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={submit}>
          <label className="text-sm font-medium">
            Equipment
            <select className={inputClass} name="equipmentId" required>
              {equipment.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.equipmentTag || item.equipmentType || item.description}
                  {item.room ? ` · ${item.room}` : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium">
            What changes
            <select
              className={inputClass}
              onChange={(event) =>
                setKind(event.target.value as "register" | "specification")
              }
              value={kind}
            >
              <option value="register">Register detail (room, system…)</option>
              <option value="specification">Specification value</option>
            </select>
          </label>
          {kind === "register" ? (
            <label className="text-sm font-medium">
              Field
              <select className={inputClass} name="field">
                {Object.entries(REGISTER_FIELD_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <>
              <label className="text-sm font-medium">
                Specification name
                <input
                  className={inputClass}
                  list="spec-field-options"
                  maxLength={100}
                  name="field"
                  onInput={vocabulary.onFieldInput}
                  required
                />
              </label>
              <label className="text-sm font-medium">
                Value type
                <select className={inputClass} name="valueType">
                  <option value="number">Number</option>
                  <option value="text">Text</option>
                  <option value="boolean">Yes / no (true / false)</option>
                  <option value="date">Date (YYYY-MM-DD)</option>
                </select>
              </label>
              <label className="text-sm font-medium">
                Units (required for numbers)
                <input className={inputClass} maxLength={40} name="unit" />
              </label>
            </>
          )}
          <label className="text-sm font-medium">
            Proposed value
            <input
              className={inputClass}
              list={kind === "specification" ? "spec-value-options" : undefined}
              maxLength={2000}
              name="value"
              required
            />
            {kind === "specification" ? vocabulary.lists : null}
          </label>
          <label className="text-sm font-medium">
            Cited source
            <select className={inputClass} name="sourceId" required>
              <option value="">Choose a project source…</option>
              {queue.sources.map((source) => (
                <option key={source._id} value={source._id}>
                  {source.title} · {revLabel(source.revision)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            Reason for the change
            <input
              className={inputClass}
              maxLength={500}
              name="reason"
              required
            />
          </label>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            Add sources from an equipment record’s “Specifications & sources”
            panel on the register.
          </p>
          {error ? (
            <p className="text-sm text-destructive sm:col-span-2" role="alert">
              {error}
            </p>
          ) : null}
          {success ? (
            <p className="text-sm text-primary sm:col-span-2" role="status">
              {success}
            </p>
          ) : null}
          <div className="sm:col-span-2">
            <Button disabled={busy} type="submit">
              Send for review
            </Button>
          </div>
        </form>
      )}
    </details>
  );
}

export function ProposalCard({
  proposal,
  scope,
  canReview,
  sources,
  expanded = true,
  onToggle,
  confirmation,
  dimmed = false,
  onDeciding,
  onDecided,
  onGone,
}: {
  proposal: Proposal;
  scope: Scope;
  canReview: boolean;
  sources: Queue["sources"];
  /** Compact cards show only the values; the details open on request. */
  expanded?: boolean;
  onToggle?: () => void;
  /** Set once a decision saved: the card shows it in place, then leaves. */
  confirmation?: string;
  /** Another card has the focus, so this one recedes. */
  dimmed?: boolean;
  /** A decision is saving: keep this card in place even if it leaves the group. */
  onDeciding?: () => void;
  /** The decision saved (its message) or failed (null). */
  onDecided?: (text: string | null) => void;
  /** The confirmation has folded away. */
  onGone?: () => void;
}) {
  const decide = useMutation(api.projectChanges.decide);
  const withdraw = useMutation(api.projectChanges.withdraw);
  const resubmit = useMutation(api.projectChanges.resubmit);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState<string | null>(null);
  // Return and Reject sit behind one "Send back" choice, with the comment.
  const [sendingBack, setSendingBack] = useState(false);
  const reasonId = useId();
  const cardRef = useRef<HTMLLIElement>(null);
  const heightBefore = useRef(0);

  // The card shrinks into its confirmation (same element, so the eye stays
  // on it), holds, then folds out of the list.
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!confirmation || !el) return;
    morphHeight(el, heightBefore.current);
    const timer = window.setTimeout(
      () => collapseAway(el, () => onGone?.()),
      CONFIRM_HOLD_MS,
    );
    return () => window.clearTimeout(timer);
    // Runs once per confirmation; onGone is a fresh closure each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmation]);

  async function run(
    task: () => Promise<unknown>,
    done: string,
    leavesList = false,
  ) {
    setBusy(true);
    setError(null);
    setSuccess(null);
    const pinned = leavesList && Boolean(onDecided);
    if (pinned) onDeciding?.();
    try {
      await task();
      if (pinned) {
        heightBefore.current = cardRef.current?.offsetHeight ?? 0;
        onDecided?.(done);
      } else setSuccess(done);
      return true;
    } catch (cause) {
      if (pinned) onDecided?.(null);
      setError(changeErrorMessage(cause));
      return false;
    } finally {
      setBusy(false);
      setPendingAction(null);
    }
  }

  async function onDecide(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as
      HTMLButtonElement | undefined;
    const action = (submitter?.value || "approve") as
      "approve" | "edit" | "reject" | "return";
    const values = new FormData(event.currentTarget);
    const comment = String(values.get("reason") || "").trim();
    setReasonError(null);
    setError(null);
    // A comment is only needed to send a change back or turn it down.
    if ((action === "return" || action === "reject") && !comment) {
      setReasonError(
        action === "return"
          ? "Add a comment so the proposer knows what to fix."
          : "Add a comment saying why this is rejected.",
      );
      event.currentTarget
        .querySelector<HTMLInputElement>("[name=reason]")
        ?.focus();
      return;
    }
    const reason =
      comment ||
      (action === "edit"
        ? "Corrected and approved by the reviewer."
        : "Approved as proposed.");
    setPendingAction(action);
    let edited: { value?: Value; unit?: string } = {};
    if (action === "edit") {
      const parsed = parseValue(
        proposal.valueType,
        String(values.get("editedValue") || ""),
      );
      if ("error" in parsed) {
        setError(parsed.error);
        setPendingAction(null);
        return;
      }
      edited = {
        value: parsed.value,
        unit: String(values.get("editedUnit") || "") || undefined,
      };
    }
    await run(
      () =>
        decide({
          ...scope,
          proposalId: proposal._id,
          action,
          reason,
          ...edited,
        }),
      {
        approve: "Approved. The previous value is kept in history.",
        edit: "Edited and approved. The proposed value is kept in the record.",
        reject: "Rejected. The current value is unchanged.",
        return: "Returned to the proposer with your comment.",
      }[action],
      true,
    );
  }

  async function onResubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const parsed = parseValue(
      proposal.valueType,
      String(values.get("value") || ""),
    );
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }
    await run(
      () =>
        resubmit({
          ...scope,
          proposalId: proposal._id,
          value: parsed.value,
          unit: String(values.get("unit") || "") || undefined,
          sourceId: (String(values.get("sourceId") || "") || undefined) as
            Id<"projectSources"> | undefined,
          reason: String(values.get("reason") || ""),
        }),
      "Resubmitted for review against the current value.",
      proposal.status === "returned",
    );
  }

  const open = proposal.status === "pending";
  const canResubmit =
    proposal.mine &&
    (proposal.status === "returned" || (open && proposal.stale));
  const source = proposal.source;
  const label = `${proposal.equipment?.label ?? "Equipment"} ${fieldLabel(proposal)} proposal`;
  if (confirmation)
    return (
      <li
        aria-label={label}
        className="rounded-2xl border border-primary/40 bg-primary/[0.06] px-5 py-4 shadow-[var(--shadow-1)] transition-colors duration-(--duration-hover)"
        ref={cardRef}
      >
        <p
          className="confirm-in flex items-start gap-3 text-sm text-primary"
          role="status"
        >
          <span className="confirm-check grid size-6 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
            <Check aria-hidden="true" className="size-3.5" />
          </span>
          <span className="pt-0.5">
            <span className="font-semibold">
              {proposal.equipment?.label ?? "Equipment"} ·{" "}
              {fieldLabel(proposal)}
            </span>
            <span className="text-foreground/80"> {confirmation}</span>
          </span>
        </p>
      </li>
    );
  return (
    <li
      aria-label={label}
      className={`rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)] transition-opacity duration-(--duration-move) ${dimmed ? "opacity-55 hover:opacity-100 focus-within:opacity-100" : ""}`}
      ref={cardRef}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">
            {[
              proposal.equipment?.equipmentType,
              proposal.equipment?.room,
              proposal.equipment?.system,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <h3 className="font-semibold">
            {proposal.equipment?.label ?? "Equipment no longer available"} ·{" "}
            {fieldLabel(proposal)}
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {proposal.origin === "import" ? <Badge>From import</Badge> : null}
          {proposal.origin === "visit" ? <Badge>From site visit</Badge> : null}
          {proposal.stale ? <Badge tone="bad">Conflict</Badge> : null}
          <Badge
            tone={
              proposal.status === "approved"
                ? "good"
                : proposal.status === "pending"
                  ? "warn"
                  : undefined
            }
          >
            {statusLabels[proposal.status]}
          </Badge>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border p-3">
          <p className="text-xs font-medium text-muted-foreground">
            {proposal.status === "approved"
              ? "Current value (after approval)"
              : "Current approved value"}
          </p>
          <p className="mt-1 text-base font-semibold">
            {show(proposal.current.value, proposal.current.unit)}
          </p>
          {proposal.current.source ? (
            <p className="text-xs text-muted-foreground">
              {proposal.current.source}
            </p>
          ) : null}
        </div>
        <div className="rounded-xl border border-amber-500/40 p-3">
          <p className="text-xs font-medium text-muted-foreground">
            {proposal.status === "approved"
              ? "Approved value"
              : "Proposed value"}
          </p>
          <p className="mt-1 text-base font-semibold">
            {show(proposal.value, proposal.unit)}
          </p>
          {proposal.editedFrom ? (
            <p className="text-xs text-muted-foreground">
              Reviewer edited from{" "}
              {show(proposal.editedFrom.value, proposal.editedFrom.unit)}
            </p>
          ) : null}
        </div>
      </div>

      {onToggle ? (
        <div className="mt-3">
          <Button
            aria-expanded={expanded}
            onClick={onToggle}
            size="sm"
            type="button"
            variant={expanded ? "ghost" : "outline"}
          >
            {expanded
              ? "Hide details"
              : canReview && open
                ? "Review"
                : "Show details"}
          </Button>
        </div>
      ) : null}

      {expanded ? (
        <>
          {proposal.stale ? (
            <p
              className="mt-3 rounded-lg border border-destructive/40 p-3 text-sm text-destructive"
              role="alert"
            >
              The record changed after this was proposed. It can’t be approved
              until the proposer brings it up to date
              {proposal.mine ? " below" : ""}.
            </p>
          ) : null}

          <dl className="mt-3 grid gap-1 text-sm">
            <div>
              <dt className="inline text-muted-foreground">Reason: </dt>
              <dd className="inline">{proposal.reason}</dd>
            </div>
            <div>
              <dt className="inline text-muted-foreground">Source: </dt>
              <dd className="inline">
                {source
                  ? `${source.title} · ${revLabel(source.revision)} · ${source.sourceDate || "date not recorded"} · ${source.citation || "citation not recorded"} · ${source.status}`
                  : proposal.importRow
                    ? `${proposal.importRow.fileName}, row ${proposal.importRow.rowNumber}`
                    : "None cited"}
                {source?.url ? (
                  <>
                    {" · "}
                    <a
                      className="text-inline"
                      href={source.url}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      Open source
                    </a>
                  </>
                ) : null}
              </dd>
            </div>
            {source?.newerSource ? (
              <p className="text-amber-700 dark:text-amber-400">
                A newer revision of this source exists: Rev{" "}
                {source.newerSource.revision || "not recorded"},{" "}
                {source.newerSource.sourceDate || "undated"}.
              </p>
            ) : null}
            <div>
              <dt className="inline text-muted-foreground">Proposed by: </dt>
              <dd className="inline">
                {proposal.proposedByLabel} ·{" "}
                {formatDateTime(proposal.proposedAt)}
              </dd>
            </div>
            {proposal.decidedByLabel && !open ? (
              <div>
                <dt className="inline text-muted-foreground">Decision: </dt>
                <dd className="inline">
                  {statusLabels[proposal.status]} by {proposal.decidedByLabel} ·{" "}
                  {proposal.decisionReason}
                </dd>
              </div>
            ) : null}
          </dl>

          <details className="mt-3 text-xs text-muted-foreground">
            <summary className="cursor-pointer">
              History ({proposal.events.length})
            </summary>
            <ol className="mt-2 grid gap-1">
              {proposal.events.map((event) => (
                <li key={event._id}>
                  {formatDateTime(event.occurredAt)} ·{" "}
                  {eventLabels[event.action]} by {event.actorLabel}
                  {event.value !== undefined
                    ? ` · ${show(event.value, event.unit)}`
                    : ""}{" "}
                  · {event.reason}
                </li>
              ))}
            </ol>
          </details>

          {proposal.status === "pending" || proposal.status === "approved" ? (
            <ImpactPanel
              approved={proposal.status === "approved"}
              proposalId={proposal._id}
              scope={scope}
            />
          ) : null}

          {error ? (
            <p className="mt-3 text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          {success ? (
            <p className="mt-3 text-sm text-primary" role="status">
              {success}
            </p>
          ) : null}

          {canReview && open ? (
            <form
              className="mt-4 grid gap-3 border-t border-border pt-4"
              noValidate
              onSubmit={onDecide}
            >
              {editing ? (
                <div className="reveal-wipe grid gap-2 sm:grid-cols-2">
                  <label className="text-sm font-medium">
                    Corrected value
                    <input
                      className={inputClass}
                      defaultValue={String(proposal.value)}
                      name="editedValue"
                      required
                    />
                  </label>
                  {proposal.kind === "specification" ? (
                    <label className="text-sm font-medium">
                      Units
                      <input
                        className={inputClass}
                        defaultValue={proposal.unit}
                        name="editedUnit"
                      />
                    </label>
                  ) : null}
                </div>
              ) : null}
              {sendingBack || !proposal.canApprove ? (
                <div className="reveal-wipe grid gap-2">
                  <label className="text-sm font-medium" htmlFor={reasonId}>
                    Comment for the proposer
                  </label>
                  <input
                    aria-describedby={
                      reasonError ? `${reasonId}-error` : undefined
                    }
                    aria-invalid={reasonError ? true : undefined}
                    autoFocus={sendingBack}
                    className={`${inputClass} mt-0`}
                    id={reasonId}
                    maxLength={500}
                    name="reason"
                    onChange={() => setReasonError(null)}
                    placeholder="What needs fixing, or why it's turned down"
                  />
                  {reasonError ? (
                    <p
                      className="text-sm text-destructive"
                      id={`${reasonId}-error`}
                      role="alert"
                    >
                      {reasonError}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {proposal.canApprove ? null : (
                <p className="text-sm text-muted-foreground">
                  {proposal.mine
                    ? "An Engineer / Designer’s change needs approval from a Lead Engineer, Segment Lead or Enterprise reviewer. You can withdraw it below."
                    : "An Engineer / Designer’s change needs approval from a Lead Engineer, Segment Lead or Enterprise reviewer. You can return or reject it."}
                </p>
              )}
              {sendingBack || !proposal.canApprove ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    className="h-10 px-4"
                    disabled={busy}
                    pending={pendingAction === "return"}
                    type="submit"
                    value="return"
                    variant="outline"
                  >
                    Return to proposer
                  </Button>
                  {proposal.canApprove ? (
                    <Button
                      className="h-10 px-3"
                      disabled={busy}
                      onClick={() => {
                        setSendingBack(false);
                        setReasonError(null);
                      }}
                      type="button"
                      variant="ghost"
                    >
                      Cancel
                    </Button>
                  ) : null}
                  {/* Set apart from the other actions so a slip can't reject. */}
                  <Button
                    className="ml-auto h-10 px-4"
                    disabled={busy}
                    pending={pendingAction === "reject"}
                    type="submit"
                    value="reject"
                    variant="destructive"
                  >
                    Reject
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <Button
                    className="h-10 px-5"
                    disabled={busy || (!editing && proposal.stale)}
                    pending={
                      pendingAction === "approve" || pendingAction === "edit"
                    }
                    type="submit"
                    value={editing ? "edit" : "approve"}
                  >
                    {editing ? "Approve corrected value" : "Approve"}
                  </Button>
                  <button
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "lg" }),
                      "text-primary hover:text-primary",
                    )}
                    disabled={busy || proposal.stale}
                    onClick={() => setEditing((value) => !value)}
                    type="button"
                  >
                    {editing ? "Cancel edit" : "Edit value first"}
                  </button>
                  <button
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "lg" }),
                      "ml-auto text-muted-foreground",
                    )}
                    disabled={busy}
                    onClick={() => {
                      setSendingBack(true);
                      setEditing(false);
                    }}
                    type="button"
                  >
                    Send back…
                  </button>
                  <p className="w-full text-xs text-muted-foreground">
                    Approving confirms you checked the value, its units, the
                    cited source and the value it replaces.
                  </p>
                </div>
              )}
            </form>
          ) : null}

          {canResubmit ? (
            <form
              className="mt-4 grid gap-2 border-t border-border pt-4 sm:grid-cols-2"
              onSubmit={onResubmit}
            >
              <p className="text-sm font-medium sm:col-span-2">
                {proposal.status === "returned"
                  ? "Answer the reviewer and resubmit"
                  : "Bring this proposal up to date with the current value"}
              </p>
              <label className="text-sm font-medium">
                Proposed value
                <input
                  className={inputClass}
                  defaultValue={String(proposal.value)}
                  name="value"
                  required
                />
              </label>
              {proposal.kind === "specification" ? (
                <>
                  <label className="text-sm font-medium">
                    Units
                    <input
                      className={inputClass}
                      defaultValue={proposal.unit}
                      name="unit"
                    />
                  </label>
                  <label className="text-sm font-medium">
                    Cited source
                    <select
                      className={inputClass}
                      defaultValue={proposal.sourceId}
                      name="sourceId"
                    >
                      {sources.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.title} · {revLabel(s.revision)}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              ) : null}
              <label className="text-sm font-medium sm:col-span-2">
                Reason
                <input
                  className={inputClass}
                  maxLength={500}
                  name="reason"
                  required
                />
              </label>
              <div className="sm:col-span-2">
                <Button disabled={busy} type="submit">
                  Resubmit for review
                </Button>
              </div>
            </form>
          ) : null}

          {proposal.mine &&
          (proposal.status === "pending" || proposal.status === "returned") ? (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-[13px] text-muted-foreground hover:text-foreground">
                Withdraw this proposal
              </summary>
              <form
                className="mt-2 flex flex-wrap items-end gap-2"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const reason = String(
                    new FormData(event.currentTarget).get("withdrawReason") ||
                      "",
                  );
                  await run(
                    () =>
                      withdraw({ ...scope, proposalId: proposal._id, reason }),
                    "Proposal withdrawn.",
                    true,
                  );
                }}
              >
                <label className="text-sm font-medium">
                  Withdraw reason
                  <input
                    className={inputClass}
                    maxLength={500}
                    name="withdrawReason"
                    required
                  />
                </label>
                <Button disabled={busy} type="submit" variant="outline">
                  Withdraw
                </Button>
              </form>
            </details>
          ) : null}
        </>
      ) : null}
    </li>
  );
}
