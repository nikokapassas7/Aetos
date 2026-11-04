"use client";

import { useMutation, useQuery } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { errorMessage, inputClass, type ProjectScope } from "../project-page";

const reviewErrors: Record<string, string> = {
  ALREADY_SUBMITTED: "A revision is already waiting for review.",
  NO_REVIEWER: "Assign a reviewer before submitting.",
  SELF_REVIEW: "The person who submitted a revision can’t review it.",
  NOT_PENDING: "That revision has already been decided. The list is refreshed.",
  DELIVERABLE_COMPLETED:
    "This output was accepted. Start a new revision to change it.",
  NOT_ACCEPTED: "Only an accepted output needs a new revision started.",
  DEPENDENCY_CYCLE: "That dependency would make a loop.",
  CONFLICT: "A newer revision exists. The list is refreshed; try again.",
};

function message(cause: unknown) {
  const value = cause instanceof Error ? cause.message : "";
  for (const [code, text] of Object.entries(reviewErrors))
    if (value.includes(code)) return text;
  return errorMessage(cause);
}

// Review, dependencies and blockers for one deliverable.
export function ReviewPanel({
  scope,
  deliverableId,
  others,
  required,
}: {
  scope: ProjectScope;
  deliverableId: Id<"projectDeliverables">;
  others: { _id: Id<"projectDeliverables">; title: string }[];
  required: boolean;
}) {
  const data = useQuery(api.projectReview.forDeliverable, {
    ...scope,
    deliverableId,
  });
  const submit = useMutation(api.projectReview.submit);
  const decide = useMutation(api.projectReview.decide);
  const startRevision = useMutation(api.projectReview.startRevision);
  const addDependency = useMutation(api.projectReview.addDependency);
  const removeDependency = useMutation(api.projectReview.removeDependency);
  const raiseBlocker = useMutation(api.projectReview.raiseBlocker);
  const resolveBlocker = useMutation(api.projectReview.resolveBlocker);
  const setRequired = useMutation(api.projectReview.setRequired);
  const [error, setError] = useState<string | null>(null);

  async function run(task: () => Promise<unknown>) {
    setError(null);
    try {
      await task();
    } catch (cause) {
      setError(message(cause));
    }
  }

  if (!data) return null;
  const latest = data.submissions[0];
  const waiting = latest?.status === "submitted";
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer text-xs font-medium text-primary">
        Review, dependencies and blockers
        {waiting ? " · revision waiting for review" : ""}
      </summary>
      <div className="mt-2 grid gap-3">
        <div>
          <h4 className="text-xs font-semibold">Revisions</h4>
          {data.submissions.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Nothing submitted yet.
            </p>
          ) : (
            <ol className="mt-1 grid gap-2">
              {data.submissions.map((row) => (
                <li
                  className="rounded-lg border border-border p-2 text-xs"
                  key={row._id}
                >
                  <strong>{row.revisionLabel}</strong> · {row.documentRef} ·{" "}
                  <span className="uppercase">{row.status}</span>
                  <br />
                  Submitted by {row.submittedByLabel},{" "}
                  {new Date(row.submittedAt).toLocaleString()}
                  {row.note ? ` · ${row.note}` : ""}
                  {row.decidedByLabel ? (
                    <>
                      <br />
                      {row.status === "returned"
                        ? "Returned"
                        : row.status === "superseded"
                          ? "Accepted, since superseded,"
                          : "Accepted"}{" "}
                      by {row.decidedByLabel}
                      {row.decisionComment ? ` — ${row.decisionComment}` : ""}
                    </>
                  ) : null}
                  {row.status === "submitted" && data.canDecide ? (
                    <form
                      className="mt-2 flex flex-wrap items-end gap-2"
                      onSubmit={(event: FormEvent<HTMLFormElement>) => {
                        event.preventDefault();
                        const submitter = (event.nativeEvent as SubmitEvent)
                          .submitter as HTMLButtonElement;
                        const comment = String(
                          new FormData(event.currentTarget).get("comment") ||
                            "",
                        );
                        void run(() =>
                          decide({
                            ...scope,
                            submissionId: row._id,
                            action: submitter.value as "accept" | "return",
                            comment,
                          }),
                        );
                      }}
                    >
                      <label className="grow font-medium">
                        Comment (required to return)
                        <input
                          className={inputClass}
                          maxLength={1000}
                          name="comment"
                        />
                      </label>
                      <Button size="sm" type="submit" value="accept">
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        type="submit"
                        value="return"
                        variant="outline"
                      >
                        Return
                      </Button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
          {data.canSubmit && !waiting && latest?.status !== "accepted" ? (
            <form
              className="mt-2 grid gap-2 sm:grid-cols-4"
              onSubmit={(event: FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                const form = event.currentTarget;
                const values = new FormData(form);
                void run(async () => {
                  await submit({
                    ...scope,
                    deliverableId,
                    revisionLabel: String(values.get("revision") || ""),
                    documentRef: String(values.get("document") || ""),
                    note: String(values.get("note") || "") || undefined,
                    expectedSeq: data.latestSeq,
                  });
                  form.reset();
                });
              }}
            >
              <label className="text-xs font-medium">
                Revision
                <input
                  className={inputClass}
                  maxLength={50}
                  name="revision"
                  required
                />
              </label>
              <label className="text-xs font-medium sm:col-span-2">
                Document or sheet reference
                <input
                  className={inputClass}
                  maxLength={500}
                  name="document"
                  required
                />
              </label>
              <label className="text-xs font-medium">
                Note
                <input className={inputClass} maxLength={500} name="note" />
              </label>
              <div>
                <Button size="sm" type="submit" variant="outline">
                  Submit for review
                </Button>
              </div>
            </form>
          ) : null}
          {latest?.status === "accepted" && data.canSubmit ? (
            <Button
              className="mt-2"
              onClick={() => {
                const reason = window.prompt(
                  "Why start a new revision? The accepted revision stays on record.",
                );
                if (reason)
                  void run(() =>
                    startRevision({ ...scope, deliverableId, reason }),
                  );
              }}
              size="sm"
              type="button"
              variant="outline"
            >
              Start a new revision
            </Button>
          ) : null}
        </div>

        <div>
          <h4 className="text-xs font-semibold">Depends on</h4>
          <ul className="text-xs">
            {data.dependencies.map((dep) => (
              <li key={dep.dependsOnId}>
                {dep.title} ({dep.workStatus.replace("_", " ")}){" "}
                <button
                  className="text-primary underline"
                  onClick={() =>
                    run(() =>
                      removeDependency({
                        ...scope,
                        deliverableId,
                        dependsOnId: dep.dependsOnId,
                      }),
                    )
                  }
                  type="button"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <form
            className="mt-1 flex items-end gap-2 text-xs font-medium"
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              const dependsOnId = String(
                new FormData(event.currentTarget).get("dependsOn"),
              ) as Id<"projectDeliverables">;
              void run(() =>
                addDependency({ ...scope, deliverableId, dependsOnId }),
              );
            }}
          >
            <label>
              Add dependency
              <select className={inputClass} name="dependsOn" required>
                {others
                  .filter((row) => row._id !== deliverableId)
                  .map((row) => (
                    <option key={row._id} value={row._id}>
                      {row.title}
                    </option>
                  ))}
              </select>
            </label>
            <Button size="sm" type="submit" variant="outline">
              Add
            </Button>
          </form>
        </div>

        <div>
          <h4 className="text-xs font-semibold">Blockers</h4>
          <ul className="grid gap-1 text-xs">
            {data.blockers.map((blocker) => (
              <li key={blocker._id}>
                {blocker.status === "open" ? "Open" : "Resolved"}:{" "}
                {blocker.description} ({blocker.raisedByLabel})
                {blocker.resolution ? ` → ${blocker.resolution}` : ""}
                {blocker.status === "open" ? (
                  <button
                    className="ml-2 text-primary underline"
                    onClick={() => {
                      const resolution = window.prompt("How was it resolved?");
                      if (resolution)
                        void run(() =>
                          resolveBlocker({
                            ...scope,
                            blockerId: blocker._id,
                            resolution,
                          }),
                        );
                    }}
                    type="button"
                  >
                    Resolve
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
          <form
            className="mt-1 flex items-end gap-2 text-xs font-medium"
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              const form = event.currentTarget;
              const description = String(
                new FormData(form).get("description") || "",
              );
              void run(async () => {
                await raiseBlocker({ ...scope, deliverableId, description });
                form.reset();
              });
            }}
          >
            <label className="grow">
              Raise a blocker
              <input
                className={inputClass}
                maxLength={500}
                name="description"
                required
              />
            </label>
            <Button size="sm" type="submit" variant="outline">
              Raise
            </Button>
          </form>
        </div>

        <label className="flex items-center gap-2 text-xs">
          <input
            checked={required}
            onChange={(event) =>
              run(() =>
                setRequired({
                  ...scope,
                  deliverableId,
                  required: event.target.checked,
                }),
              )
            }
            type="checkbox"
          />
          Required for stage readiness
        </label>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </details>
  );
}

const stateLabels = {
  ready: "Ready",
  blocked: "Blocked",
  overdue: "Overdue",
  incomplete: "Incomplete",
  not_configured: "No required deliverables",
} as const;

export function Readiness({ scope }: { scope: ProjectScope }) {
  const today = new Date().toISOString().slice(0, 10);
  const data = useQuery(api.projectReview.readiness, { ...scope, today });
  if (!data || data.stages.length === 0) return null;
  return (
    <section
      aria-label="Stage readiness"
      className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)]"
    >
      <h2 className="text-[15px] font-semibold">Stage readiness</h2>
      <p className="mt-1 text-xs text-muted-foreground">{data.note}</p>
      <ul className="mt-3 grid gap-2 text-sm">
        {data.stages.map((stage) => (
          <li
            className="rounded-xl border border-border p-3"
            key={stage.stageId}
          >
            <p className="font-medium">
              {stage.name} · {stateLabels[stage.state]}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                {stage.acceptedCount} of {stage.requiredCount} required accepted
                {stage.optionalCount
                  ? ` · ${stage.optionalCount} optional`
                  : ""}
              </span>
            </p>
            {stage.deliverables
              .filter((row) => row.reasons.length)
              .map((row) => (
                <p
                  className="text-xs text-muted-foreground"
                  key={row.deliverableId}
                >
                  {row.title}: {row.reasons.map((r) => r.text).join("; ")}
                </p>
              ))}
          </li>
        ))}
      </ul>
    </section>
  );
}
