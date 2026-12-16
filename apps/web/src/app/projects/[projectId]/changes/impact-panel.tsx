"use client";

import { useMutation, useQuery } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { errorMessage, inputClass, type ProjectScope } from "../project-page";
import { formatDate } from "@/lib/format";

export const dispositionLabels: Record<string, string> = {
  open: "Not yet answered",
  updated: "Updated",
  not_affected: "Not affected",
  needs_clarification: "Needs clarification",
  waived: "Waived",
};

// Potentially affected deliverables for one change, with the owner's answer.
export function ImpactPanel({
  scope,
  proposalId,
  approved,
}: {
  scope: ProjectScope;
  proposalId: Id<"projectChangeProposals">;
  approved: boolean;
}) {
  const data = useQuery(api.projectImpact.forChange, { ...scope, proposalId });
  const catalog = useQuery(api.projectImpact.deliverables, scope);
  const suggest = useMutation(api.projectImpact.suggestImpacts);
  const link = useMutation(api.projectImpact.linkDeliverable);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function run(task: () => Promise<unknown>, done?: string) {
    setError(null);
    setNote(null);
    try {
      await task();
      if (done) setNote(done);
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  async function onLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    await run(async () => {
      await link({
        ...scope,
        proposalId,
        deliverableId: String(
          values.get("deliverable"),
        ) as Id<"projectDeliverables">,
        basis: String(values.get("basis") || ""),
      });
      form.reset();
    });
  }

  if (!data) return null;
  const unresolved = data.links.filter((item) =>
    ["open", "needs_clarification"].includes(item.disposition),
  ).length;
  return (
    <details
      aria-label="Potentially affected deliverables"
      className="mt-4 rounded-xl border border-border p-3"
      open={unresolved > 0}
    >
      <summary className="cursor-pointer text-sm font-semibold">
        Affected deliverables ({data.links.length})
        {unresolved ? ` · ${unresolved} unanswered` : ""}
      </summary>
      <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
        <Button
          onClick={() =>
            run(async () => {
              const result = await suggest({ ...scope, proposalId });
              setNote(
                result.created
                  ? `${result.created} deliverable${result.created === 1 ? "" : "s"} suggested from shared room, system or equipment.`
                  : "No further deliverables share context with this equipment.",
              );
            })
          }
          size="sm"
          type="button"
          variant="outline"
        >
          Suggest from context
        </Button>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{data.notice}</p>
      {data.links.length ? (
        <ul className="mt-3 grid gap-2">
          {data.links.map((item) => (
            <ImpactLink
              approved={approved}
              canWaive={data.canWaive}
              item={item}
              key={item._id}
              onError={setError}
              scope={scope}
            />
          ))}
        </ul>
      ) : null}
      {catalog?.deliverables.length ? (
        <form
          className="mt-3 flex flex-wrap items-end gap-2 text-xs font-medium"
          onSubmit={onLink}
        >
          <label>
            Add a deliverable
            <select className={inputClass} name="deliverable" required>
              {catalog.deliverables
                .filter((row) => row.active)
                .map((row) => (
                  <option key={row._id} value={row._id}>
                    {row.title}
                  </option>
                ))}
            </select>
          </label>
          <label className="grow">
            Why it may be affected
            <input
              className={inputClass}
              maxLength={500}
              name="basis"
              required
            />
          </label>
          <Button size="sm" type="submit" variant="outline">
            Link
          </Button>
        </form>
      ) : null}
      {error ? (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {note ? (
        <p className="mt-2 text-sm text-primary" role="status">
          {note}
        </p>
      ) : null}
    </details>
  );
}

type Link = NonNullable<
  ReturnType<typeof useQuery<typeof api.projectImpact.forChange>>
>["links"][number];

function ImpactLink({
  item,
  scope,
  approved,
  canWaive,
  onError,
}: {
  item: Link;
  scope: ProjectScope;
  approved: boolean;
  canWaive: boolean;
  onError: (message: string | null) => void;
}) {
  const record = useMutation(api.projectImpact.recordDisposition);
  const reopen = useMutation(api.projectImpact.reopen);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as
      HTMLButtonElement | undefined;
    const values = new FormData(event.currentTarget);
    onError(null);
    try {
      await record({
        ...scope,
        linkId: item._id,
        disposition: (submitter?.value || "not_affected") as
          "updated" | "not_affected" | "needs_clarification" | "waived",
        reason: String(values.get("reason") || ""),
      });
    } catch (cause) {
      onError(errorMessage(cause));
    }
  }

  const resolved = !["open", "needs_clarification"].includes(item.disposition);
  return (
    <li className="rounded-lg border border-border p-3 text-sm">
      <p className="font-medium">
        {item.deliverable?.title ?? "Deliverable removed"}{" "}
        <span className="text-xs font-normal text-muted-foreground">
          {item.deliverable?.ownerLabel
            ? `· Owner ${item.deliverable.ownerLabel}`
            : "· No owner assigned"}
        </span>
      </p>
      <p className="text-xs text-muted-foreground">
        {item.basis} · <strong>{dispositionLabels[item.disposition]}</strong>
        {item.reason
          ? ` — ${item.reason} (${item.dispositionByLabel}, ${formatDate(item.dispositionAt ?? 0)})`
          : ""}
      </p>
      {approved ? (
        <form
          className="mt-2 flex flex-wrap items-end gap-2"
          onSubmit={onSubmit}
        >
          <label className="grow text-xs font-medium">
            Reason (required)
            <input
              className={inputClass}
              maxLength={500}
              name="reason"
              required
            />
          </label>
          <Button size="sm" type="submit" value="updated" variant="outline">
            Updated
          </Button>
          <Button
            size="sm"
            type="submit"
            value="not_affected"
            variant="outline"
          >
            Not affected
          </Button>
          <Button
            size="sm"
            type="submit"
            value="needs_clarification"
            variant="outline"
          >
            Needs clarification
          </Button>
          {canWaive ? (
            <Button size="sm" type="submit" value="waived" variant="outline">
              Waive
            </Button>
          ) : null}
          {resolved ? (
            <Button
              onClick={async () => {
                onError(null);
                try {
                  await reopen({
                    ...scope,
                    linkId: item._id,
                    reason: "Reopened for another look",
                  });
                } catch (cause) {
                  onError(errorMessage(cause));
                }
              }}
              size="sm"
              type="button"
              variant="ghost"
            >
              Reopen
            </Button>
          ) : null}
        </form>
      ) : (
        <p className="mt-1 text-xs text-muted-foreground">
          Answers can be recorded once the change is approved.
        </p>
      )}
    </li>
  );
}
