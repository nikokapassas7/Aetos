"use client";

import { useMutation, useQuery } from "convex/react";
import { X } from "lucide-react";
import { useState } from "react";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { Panel, Pill } from "@/components/ui/panel";
import { roleLabels } from "@/components/workspace-shell";
import { errorMessage, type ProjectScope } from "./project-page";

const selectClass =
  "h-9 rounded-lg border border-input bg-background px-2 text-[13px]";

/**
 * Who is on the project and which segment it sits in. Segment Leads (and
 * Enterprise) put people on the project; everyone else just sees the list.
 */
export function ProjectPeople({ scope }: { scope: ProjectScope }) {
  const data = useQuery(api.segments.projectPeople, scope);
  const segments = useQuery(api.segments.list, { firmId: scope.firmId });
  const setMember = useMutation(api.segments.setProjectMember);
  const setSegment = useMutation(api.segments.setProjectSegment);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  if (data === undefined)
    return (
      <Panel className="h-full" title="People">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </Panel>
    );

  const choices =
    segments?.segments.filter(
      (segment) =>
        !segment.archived &&
        (segments.canManage || segments.mine.includes(segment._id)),
    ) ?? [];

  return (
    <Panel
      className="h-full"
      description={
        data.level === "view"
          ? "You can read this project. To make changes, ask a Segment Lead to put you on it."
          : undefined
      }
      title={`People (${data.people.length})`}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Segment</span>
        {data.canMove && choices.length ? (
          <select
            aria-label="Project segment"
            className={selectClass}
            disabled={busy}
            onChange={(event) =>
              run(() =>
                setSegment({
                  ...scope,
                  segmentId: (event.target.value ||
                    null) as Id<"segments"> | null,
                }),
              )
            }
            value={data.segment?._id ?? ""}
          >
            {segments?.canManage || !data.segment ? (
              <option value="">None</option>
            ) : null}
            {data.segment &&
            !choices.some((segment) => segment._id === data.segment?._id) ? (
              <option value={data.segment._id}>{data.segment.name}</option>
            ) : null}
            {choices.map((segment) => (
              <option key={segment._id} value={segment._id}>
                {segment.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="font-medium">{data.segment?.name ?? "None"}</span>
        )}
      </div>
      {data.people.length ? (
        <ul className="divide-y divide-border/70">
          {data.people.map((person) => (
            <li
              className="flex items-center justify-between gap-2 py-2"
              key={person.subject}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{person.label}</p>
                <p className="text-[13px] text-muted-foreground">
                  {roleLabels[person.role]}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {person.reviewer ? <Pill tone="info">Reviewer</Pill> : null}
                {person.creator ? <Pill>Started it</Pill> : null}
                {data.canAssign && person.assigned ? (
                  <button
                    aria-label={`Take ${person.label} off this project`}
                    className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                    disabled={busy}
                    onClick={() =>
                      run(() =>
                        setMember({
                          ...scope,
                          subject: person.subject,
                          active: false,
                        }),
                      )
                    }
                    type="button"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          Nobody is on this project yet.
        </p>
      )}
      {data.canAssign && data.candidates.length ? (
        <select
          aria-label="Put someone on this project"
          className={`${selectClass} mt-3 w-full`}
          disabled={busy}
          onChange={(event) => {
            const subject = event.target.value;
            if (subject)
              void run(() => setMember({ ...scope, subject, active: true }));
          }}
          value=""
        >
          <option value="">Put someone on this project…</option>
          {data.candidates.map((person) => (
            <option key={person.subject} value={person.subject}>
              {person.label} · {roleLabels[person.role]}
              {data.segment && !person.inSegment ? " (other segment)" : ""}
            </option>
          ))}
        </select>
      ) : null}
      {error ? (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </Panel>
  );
}
