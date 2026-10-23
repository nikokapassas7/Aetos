"use client";

import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { useState } from "react";
import { api } from "../../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";

export function SuggestionReview({ visitId }: { visitId: string }) {
  return (
    <>
      <AuthLoading>
        <main className="min-h-screen p-8">
          <p role="status">Connecting your account…</p>
        </main>
      </AuthLoading>
      <Unauthenticated>
        <main className="min-h-screen p-8">
          <h1 className="text-2xl font-semibold">
            Sign in to review suggestions
          </h1>
          <Link
            className="mt-4 inline-block text-primary underline"
            href="/sign-in"
          >
            Sign in
          </Link>
        </main>
      </Unauthenticated>
      <Authenticated>
        <SuggestionContent visitId={visitId as Id<"siteVisits">} />
      </Authenticated>
    </>
  );
}

function SuggestionContent({ visitId }: { visitId: Id<"siteVisits"> }) {
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const suggestions = useQuery(
    api.suggestions.listForVisit,
    workspace ? { firmId: workspace.firmId, visitId } : "skip",
  );
  const fieldStates = useQuery(
    api.suggestions.getFieldStates,
    workspace ? { firmId: workspace.firmId, visitId } : "skip",
  );
  const decisionHistory = useQuery(
    api.suggestions.getFieldDecisionHistory,
    workspace ? { firmId: workspace.firmId, visitId } : "skip",
  );
  const visit = useQuery(
    api.preparation.getVisit,
    workspace ? { firmId: workspace.firmId, visitId } : "skip",
  );
  const evidence = useQuery(
    api.evidence.listForVisit,
    workspace ? { firmId: workspace.firmId, visitId } : "skip",
  );
  const decide = useMutation(api.suggestions.decide);
  const setObservationState = useMutation(api.suggestions.setObservationState);
  const [corrections, setCorrections] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const canDecide = workspace?.role === "engineer";

  async function recordDecision(
    suggestion: NonNullable<typeof suggestions>[number],
    action: "accept" | "change" | "reject",
  ) {
    if (!workspace) return;
    const key = `${suggestion.equipmentId}:${suggestion.field}`;
    const fieldRevision =
      fieldStates?.find(
        (state) =>
          state.equipmentId === suggestion.equipmentId &&
          state.field === suggestion.field,
      )?.revision ?? 0;
    setSaving(suggestion.suggestionId);
    setMessage(null);
    try {
      await decide({
        firmId: workspace.firmId,
        suggestionId: suggestion.suggestionId,
        expectedRevision: suggestion.revision,
        expectedFieldRevision: fieldRevision,
        idempotencyKey: crypto.randomUUID(),
        action,
        ...(action === "change"
          ? { resultingValue: corrections[key] ?? "" }
          : {}),
      });
      setMessage("Engineer decision saved with its source and history.");
    } catch {
      setMessage(
        "That decision was not saved. The suggestion or equipment field changed; refresh and review the latest values.",
      );
    } finally {
      setSaving(null);
    }
  }

  async function setObservation(
    equipmentId: Id<"equipment">,
    field: "equipmentTag" | "description" | "location",
    state: "not_observed" | "confirmed_missing",
  ) {
    if (!workspace) return;
    const current = fieldStates?.find(
      (item) => item.equipmentId === equipmentId && item.field === field,
    );
    const key = `${equipmentId}:${field}`;
    setSaving(key);
    setMessage(null);
    try {
      await setObservationState({
        firmId: workspace.firmId,
        visitId,
        equipmentId,
        field,
        state,
        expectedRevision: current?.revision ?? 0,
        idempotencyKey: crypto.randomUUID(),
      });
      setMessage(
        state === "not_observed"
          ? "Saved as Not Observed. This does not mean the information is missing."
          : "Saved as Engineer Confirmed Missing.",
      );
    } catch {
      setMessage(
        "That observation was not saved. Refresh and review the latest state.",
      );
    } finally {
      setSaving(null);
    }
  }

  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between border-b border-border pb-5">
          <div>
            <Link className="text-sm font-semibold text-primary" href="/">
              Aetos Flow
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">
              Engineer review · Suggestions
            </p>
          </div>
          <UserButton />
        </header>
        <p className="mt-8">
          <Link
            className="text-sm text-primary underline"
            href={`/visits/${visitId}/review`}
          >
            ← Evidence review
          </Link>
        </p>
        {visit === undefined ||
        suggestions === undefined ||
        fieldStates === undefined ||
        evidence === undefined ||
        decisionHistory === undefined ? (
          <p className="mt-8" role="status">
            Loading visit suggestions…
          </p>
        ) : visit === null ? (
          <h1 className="mt-8 text-2xl font-semibold">Visit not available</h1>
        ) : (
          <>
            <section className="mt-8">
              <p className="text-sm text-muted-foreground">
                {visit.project?.name} · {visit.project?.siteName}
              </p>
              <h1 className="mt-1 text-3xl font-semibold">Suggestion review</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
                Suggestions are unconfirmed proposals. Review the source
                evidence and existing equipment information before accepting,
                changing, or rejecting one. No AI processing is connected in
                this increment.
              </p>
            </section>
            {message ? (
              <p className="mt-4 text-sm" role="status">
                {message}
              </p>
            ) : null}
            <section className="mt-7 space-y-4" aria-label="Suggestions">
              {suggestions.length === 0 ? (
                <p className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
                  No suggestions are available for this visit yet. Suggestions
                  will appear here only after a future approved processor adds
                  source-linked proposals.
                </p>
              ) : (
                suggestions.map((suggestion) => {
                  const fieldKey = `${suggestion.equipmentId}:${suggestion.field}`;
                  const equipment = visit.equipment.find(
                    (item) => item._id === suggestion.equipmentId,
                  );
                  const currentState = fieldStates.find(
                    (state) =>
                      state.equipmentId === suggestion.equipmentId &&
                      state.field === suggestion.field,
                  );
                  return (
                    <article
                      className="rounded-xl border border-border bg-card p-5"
                      key={suggestion.suggestionId}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            {equipment?.equipmentTag ??
                              equipment?.description ??
                              "Equipment"}{" "}
                            · {suggestion.field}
                          </p>
                          <h2 className="mt-2 text-lg font-semibold">
                            {suggestion.status === "unconfirmed"
                              ? "Unconfirmed suggestion"
                              : `Engineer decision: ${suggestion.status}`}
                          </h2>
                        </div>
                        <span className="rounded-full bg-secondary px-3 py-1 text-xs">
                          Revision {suggestion.revision}
                        </span>
                      </div>
                      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                        <div>
                          <dt className="text-muted-foreground">
                            Existing equipment information
                          </dt>
                          <dd className="mt-1">
                            {suggestion.previousValue ?? "No imported value"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">
                            Suggested value · unconfirmed
                          </dt>
                          <dd className="mt-1">{suggestion.proposedValue}</dd>
                        </div>
                      </dl>
                      <div className="mt-4">
                        <p className="text-sm font-medium">
                          Supporting evidence
                        </p>
                        <ul className="mt-2 space-y-1 text-sm">
                          {suggestion.sourceEvidenceIds.map((evidenceId) => {
                            const source = evidence.find(
                              (item) => item._id === evidenceId,
                            );
                            return (
                              <li key={evidenceId}>
                                <Link
                                  className="text-primary underline"
                                  href={`/visits/${visitId}/review#evidence-${evidenceId}`}
                                >
                                  Open {source?.sourceName ?? "source evidence"}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                      {currentState ? (
                        <p className="mt-4 text-sm" role="status">
                          Field state: {currentState.state.replaceAll("_", " ")}
                          {currentState.state === "observed" &&
                          currentState.value
                            ? ` · ${currentState.value}`
                            : ""}
                        </p>
                      ) : null}
                      {suggestion.sourceEvidenceIds.length === 0 ? (
                        <p className="mt-3 text-sm text-destructive">
                          This suggestion has no supporting evidence and cannot
                          be decided.
                        </p>
                      ) : null}
                      <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
                        {!canDecide ? (
                          <p className="text-sm text-muted-foreground">
                            Firm administrators can review this page. Only the
                            assigned lead engineer can record an engineering
                            decision.
                          </p>
                        ) : null}
                        <label className="text-sm font-medium">
                          Correct the suggested value
                          <input
                            aria-label={`Correct ${suggestion.field}`}
                            className="mt-2 h-10 w-full rounded-lg border border-input bg-background px-3 sm:max-w-xl"
                            disabled={
                              !canDecide || saving === suggestion.suggestionId
                            }
                            onChange={(event) =>
                              setCorrections((current) => ({
                                ...current,
                                [fieldKey]: event.target.value,
                              }))
                            }
                            value={corrections[fieldKey] ?? ""}
                          />
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            disabled={
                              !canDecide ||
                              saving !== null ||
                              suggestion.sourceEvidenceIds.length === 0
                            }
                            onClick={() =>
                              void recordDecision(suggestion, "accept")
                            }
                            type="button"
                          >
                            Accept suggestion
                          </Button>
                          <Button
                            disabled={
                              !canDecide ||
                              saving !== null ||
                              suggestion.sourceEvidenceIds.length === 0 ||
                              !corrections[fieldKey]?.trim()
                            }
                            onClick={() =>
                              void recordDecision(suggestion, "change")
                            }
                            type="button"
                            variant="outline"
                          >
                            Save correction
                          </Button>
                          <Button
                            disabled={
                              !canDecide ||
                              saving !== null ||
                              suggestion.sourceEvidenceIds.length === 0
                            }
                            onClick={() =>
                              void recordDecision(suggestion, "reject")
                            }
                            type="button"
                            variant="outline"
                          >
                            Reject suggestion
                          </Button>
                        </div>
                      </div>
                      <details className="mt-4">
                        <summary className="cursor-pointer text-sm text-muted-foreground">
                          Decision history ({suggestion.decisions.length})
                        </summary>
                        <ol className="mt-2 space-y-2 text-xs text-muted-foreground">
                          {suggestion.decisions.map((decision) => (
                            <li
                              key={`${suggestion.suggestionId}-${decision.revision}`}
                            >
                              Revision {decision.revision} · {decision.action}
                              {decision.resultingValue
                                ? ` · ${decision.resultingValue}`
                                : ""}
                              {" · "}
                              {decision.actor} ·{" "}
                              {new Date(decision.decidedAt).toLocaleString()}
                            </li>
                          ))}
                        </ol>
                      </details>
                    </article>
                  );
                })
              )}
            </section>
            <section className="mt-10 rounded-xl border border-border bg-card p-5">
              <h2 className="text-xl font-semibold">
                Equipment observation states
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Not Observed means no observation was made. Confirmed Missing is
                an explicit engineer conclusion.
              </p>
              <div className="mt-4 space-y-4">
                {visit.equipment.map((equipment) => (
                  <article
                    className="rounded-lg border border-border p-4"
                    key={equipment._id}
                  >
                    <h3 className="font-medium">
                      {equipment.equipmentTag ??
                        equipment.description ??
                        "Equipment"}
                    </h3>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      {(
                        ["equipmentTag", "description", "location"] as const
                      ).map((field) => {
                        const current = fieldStates.find(
                          (state) =>
                            state.equipmentId === equipment._id &&
                            state.field === field,
                        );
                        return (
                          <div
                            className="rounded-md bg-secondary/50 p-3"
                            key={field}
                          >
                            <p className="text-sm font-medium">{field}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {current?.state.replaceAll("_", " ") ??
                                "No observation state recorded"}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Button
                                disabled={!canDecide || saving !== null}
                                onClick={() =>
                                  void setObservation(
                                    equipment._id,
                                    field,
                                    "not_observed",
                                  )
                                }
                                size="sm"
                                type="button"
                                variant="outline"
                              >
                                Not Observed
                              </Button>
                              <Button
                                disabled={!canDecide || saving !== null}
                                onClick={() =>
                                  void setObservation(
                                    equipment._id,
                                    field,
                                    "confirmed_missing",
                                  )
                                }
                                size="sm"
                                type="button"
                                variant="outline"
                              >
                                Confirm Missing
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                ))}
              </div>
            </section>
            <section className="mt-8 rounded-xl border border-border bg-card p-5">
              <h2 className="text-xl font-semibold">
                Engineer decision history
              </h2>
              {decisionHistory.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  No engineer decisions have been recorded for this visit.
                </p>
              ) : (
                <ol className="mt-4 space-y-3">
                  {decisionHistory.map((decision, index) => {
                    const equipment = visit.equipment.find(
                      (item) => item._id === decision.equipmentId,
                    );
                    return (
                      <li
                        className="border-t border-border pt-3 text-sm"
                        key={`${decision.equipmentId}-${decision.field}-${decision.revision}-${index}`}
                      >
                        <p className="font-medium">
                          {equipment?.equipmentTag ??
                            equipment?.description ??
                            "Equipment"}{" "}
                          · {decision.field}
                        </p>
                        <p className="mt-1 text-muted-foreground">
                          {decision.action.replaceAll("_", " ")}
                          {decision.resultingValue
                            ? ` · ${decision.resultingValue}`
                            : ""}
                          {" · "}
                          {decision.actor} ·{" "}
                          {new Date(decision.decidedAt).toLocaleString()}
                        </p>
                        {decision.sourceEvidenceIds.length ? (
                          <p className="mt-1">
                            {decision.sourceEvidenceIds.map((evidenceId) => {
                              const source = evidence.find(
                                (item) => item._id === evidenceId,
                              );
                              return (
                                <Link
                                  className="mr-3 text-primary underline"
                                  href={`/visits/${visitId}/review#evidence-${evidenceId}`}
                                  key={evidenceId}
                                >
                                  Source: {source?.sourceName ?? "evidence"}
                                </Link>
                              );
                            })}
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
