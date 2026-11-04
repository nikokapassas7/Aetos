"use client";

import { useMutation, useQuery } from "convex/react";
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

type Method = "email" | "portal" | "post" | "hand" | "other";

function message(cause: unknown) {
  const value = cause instanceof Error ? cause.message : "";
  if (value.includes("OVERRIDE_REQUIRED"))
    return "Some selected work isn’t accepted, is blocked or has unanswered change impacts. Give a reason to issue it anyway.";
  return errorMessage(cause);
}

export function ProjectIssues() {
  return (
    <ProjectPage
      crumb="Issue packages"
      description="Packages of accepted deliverable revisions and a manual log of what was sent. Aetos Flow does not send anything: record it here after you have issued it."
      title="Issue packages and transmittals"
    >
      {(scope) => <Issues scope={scope} />}
    </ProjectPage>
  );
}

function Issues({ scope }: { scope: ProjectScope }) {
  const data = useQuery(api.projectTransmittals.packages, scope);
  const assemble = useMutation(api.projectTransmittals.assemble);
  const reissue = useMutation(api.projectTransmittals.reissue);
  const log = useMutation(api.projectTransmittals.logTransmittal);
  const addEvent = useMutation(api.projectTransmittals.addTransmittalEvent);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Id<"projectDeliverables">[]>([]);

  async function run(task: () => Promise<unknown>) {
    setError(null);
    try {
      await task();
    } catch (cause) {
      setError(message(cause));
    }
  }

  if (data === undefined)
    return (
      <p className="mt-6 text-sm text-muted-foreground" role="status">
        Loading packages…
      </p>
    );
  const flagged = data.choices.filter(
    (choice) => selected.includes(choice._id) && choice.flags.length,
  );
  return (
    <>
      <p className="mt-4 rounded-xl border border-border p-3 text-sm text-muted-foreground">
        {data.notice}
      </p>
      {error ? (
        <p className="mt-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {data.canIssue ? (
        <section
          aria-label="Assemble a package"
          className="mt-6 rounded-2xl border border-border bg-card p-5"
        >
          <h2 className="text-[15px] font-semibold">Assemble a package</h2>
          {data.choices.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Add deliverables first on the stages page.
            </p>
          ) : (
            <form
              className="mt-3 grid gap-3 sm:grid-cols-2"
              onSubmit={(event: FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                const form = event.currentTarget;
                const values = new FormData(form);
                void run(async () => {
                  await assemble({
                    ...scope,
                    title: String(values.get("title") || ""),
                    purpose: String(values.get("purpose") || ""),
                    deliverableIds: selected,
                    overrideReason:
                      String(values.get("override") || "") || undefined,
                  });
                  form.reset();
                  setSelected([]);
                });
              }}
            >
              <label className="text-xs font-medium">
                Title
                <input
                  className={inputClass}
                  maxLength={200}
                  name="title"
                  required
                />
              </label>
              <label className="text-xs font-medium">
                Purpose (permit, tender, construction…)
                <input
                  className={inputClass}
                  maxLength={300}
                  name="purpose"
                  required
                />
              </label>
              <fieldset className="text-sm sm:col-span-2">
                <legend className="text-xs font-medium">Deliverables</legend>
                {data.choices.map((choice) => (
                  <label className="block" key={choice._id}>
                    <input
                      checked={selected.includes(choice._id)}
                      onChange={(event) =>
                        setSelected(
                          event.target.checked
                            ? [...selected, choice._id]
                            : selected.filter((id) => id !== choice._id),
                        )
                      }
                      type="checkbox"
                    />{" "}
                    {choice.title} ·{" "}
                    {choice.revisionLabel
                      ? `accepted ${choice.revisionLabel}`
                      : "no accepted revision"}
                    {choice.flags.length ? (
                      <span className="text-destructive">
                        {" "}
                        — {choice.flags.join(", ")}
                      </span>
                    ) : null}
                  </label>
                ))}
              </fieldset>
              {flagged.length ? (
                <label className="text-xs font-medium sm:col-span-2">
                  Reason to issue work that isn’t ready ({flagged.length}{" "}
                  flagged)
                  <input
                    className={inputClass}
                    maxLength={500}
                    name="override"
                    required
                  />
                </label>
              ) : null}
              <div className="sm:col-span-2">
                <Button disabled={!selected.length} type="submit">
                  Assemble package
                </Button>
              </div>
            </form>
          )}
        </section>
      ) : null}

      <section aria-label="Packages" className="mt-6 grid gap-4">
        {data.packages.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
            No packages yet.
          </p>
        ) : null}
        {data.packages.map((pkg) => (
          <article
            className="rounded-2xl border border-border bg-card p-5"
            key={pkg._id}
          >
            <h3 className="font-semibold">
              Issue {pkg.number}: {pkg.title}
              {pkg.replacedByLaterIssue ? " (reissued later)" : ""}
            </h3>
            <p className="text-xs text-muted-foreground">
              {pkg.purpose} · assembled by {pkg.createdByLabel},{" "}
              {new Date(pkg.createdAt).toLocaleString()}
              {pkg.reissueReason ? ` · Reissue: ${pkg.reissueReason}` : ""}
            </p>
            {pkg.override ? (
              <p className="mt-1 text-xs text-destructive">
                Includes work that wasn’t ready. Reason: {pkg.override.reason}
              </p>
            ) : null}
            <ul className="mt-2 text-sm">
              {pkg.items.map((item) => (
                <li key={item._id}>
                  {item.deliverableTitle} ·{" "}
                  {item.revisionLabel
                    ? `${item.revisionLabel} (${item.documentRef})`
                    : "no accepted revision"}
                  {item.flags.length ? ` · ${item.flags.join(", ")}` : ""}
                </li>
              ))}
            </ul>
            <h4 className="mt-3 text-xs font-semibold">
              Transmittals ({pkg.transmittals.length})
            </h4>
            <ul className="grid gap-2 text-xs">
              {pkg.transmittals.map((t) => (
                <li className="rounded-lg border border-border p-2" key={t._id}>
                  Sent {new Date(t.sentAt).toLocaleString()} by {t.method} to{" "}
                  {t.recipients
                    .map((r) =>
                      r.organisation ? `${r.name} (${r.organisation})` : r.name,
                    )
                    .join(", ")}{" "}
                  · {t.purpose}
                  {t.reference ? ` · Ref ${t.reference}` : ""} · logged by{" "}
                  {t.loggedByLabel}
                  {t.events.map((event) => (
                    <p key={event._id}>
                      {event.action.replace("_", " ")}: {event.detail} (
                      {event.actorLabel},{" "}
                      {new Date(event.occurredAt).toLocaleDateString()})
                    </p>
                  ))}
                  {data.canIssue ? (
                    <button
                      className="mt-1 text-primary underline"
                      onClick={() => {
                        const detail = window.prompt(
                          "Receipt evidence (who confirmed, how)?",
                        );
                        if (detail)
                          void run(() =>
                            addEvent({
                              ...scope,
                              transmittalId: t._id,
                              action: "receipt_confirmed",
                              detail,
                            }),
                          );
                      }}
                      type="button"
                    >
                      Record receipt
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
            {data.canIssue ? (
              <>
                <form
                  className="mt-3 grid gap-2 sm:grid-cols-5"
                  onSubmit={(event: FormEvent<HTMLFormElement>) => {
                    event.preventDefault();
                    const form = event.currentTarget;
                    const values = new FormData(form);
                    void run(async () => {
                      await log({
                        ...scope,
                        packageId: pkg._id,
                        recipients: [
                          {
                            name: String(values.get("name") || ""),
                            organisation:
                              String(values.get("org") || "") || undefined,
                          },
                        ],
                        method: String(values.get("method")) as Method,
                        sentAt: new Date(
                          String(values.get("sentAt")),
                        ).getTime(),
                        purpose: pkg.purpose,
                        reference:
                          String(values.get("reference") || "") || undefined,
                      });
                      form.reset();
                    });
                  }}
                >
                  <label className="text-xs font-medium">
                    Recipient
                    <input className={inputClass} name="name" required />
                  </label>
                  <label className="text-xs font-medium">
                    Organisation
                    <input className={inputClass} name="org" />
                  </label>
                  <label className="text-xs font-medium">
                    Method
                    <select className={inputClass} name="method">
                      <option value="email">Email</option>
                      <option value="portal">Portal</option>
                      <option value="post">Post</option>
                      <option value="hand">By hand</option>
                      <option value="other">Other</option>
                    </select>
                  </label>
                  <label className="text-xs font-medium">
                    Sent
                    <input
                      className={inputClass}
                      name="sentAt"
                      required
                      type="datetime-local"
                    />
                  </label>
                  <label className="text-xs font-medium">
                    Reference
                    <input className={inputClass} name="reference" />
                  </label>
                  <div className="sm:col-span-5">
                    <Button size="sm" type="submit" variant="outline">
                      Log that this was sent
                    </Button>{" "}
                    <Button
                      onClick={() => {
                        const reason = window.prompt(
                          "Why reissue? The original and its log stay unchanged.",
                        );
                        if (reason)
                          void run(() =>
                            reissue({
                              ...scope,
                              packageId: pkg._id,
                              reason,
                              overrideReason:
                                window.prompt(
                                  "If any work isn’t ready, give the reason to issue it anyway (otherwise leave blank).",
                                ) || undefined,
                            }),
                          );
                      }}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      Reissue
                    </Button>
                  </div>
                </form>
              </>
            ) : null}
          </article>
        ))}
      </section>
    </>
  );
}
