"use client";

import { useMutation } from "convex/react";
import { ChevronDown, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/modal";
import { Panel } from "@/components/ui/panel";

type Segment = { _id: Id<"segments">; name: string; archived: boolean };

const errors: Record<string, string> = {
  SEGMENT_NAME_TAKEN: "There is already a segment with that name.",
  INVALID_SEGMENT_NAME: "Use a name of 1 to 60 characters.",
};

function messageFor(cause: unknown, fallback: string) {
  const text = cause instanceof Error ? cause.message : "";
  const code = Object.keys(errors).find((key) => text.includes(key));
  return code ? errors[code] : fallback;
}

/** Company > segments. Enterprise adds and renames segments here. */
export function SegmentsPanel({
  firmId,
  segments,
}: {
  firmId: Id<"firms">;
  segments: Segment[];
}) {
  const create = useMutation(api.segments.create);
  const update = useMutation(api.segments.update);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<Id<"segments"> | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const live = segments.filter((segment) => !segment.archived);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await create({ firmId, name });
      setName("");
    } catch (cause) {
      setError(messageFor(cause, "We couldn’t add this segment."));
    } finally {
      setBusy(false);
    }
  }

  async function rename(segmentId: Id<"segments">) {
    setBusy(true);
    setError(null);
    try {
      await update({ firmId, segmentId, name: draft });
      setEditing(null);
    } catch (cause) {
      setError(messageFor(cause, "We couldn’t rename this segment."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      className="mt-6"
      description="Segments group projects and people, for example Mechanical or Electrical. Set a project’s segment on its Overview."
      title={`Segments (${live.length})`}
    >
      {live.length ? (
        <ul className="mb-4 flex flex-wrap gap-2">
          {live.map((segment) =>
            editing === segment._id ? (
              <li className="flex items-center gap-2" key={segment._id}>
                <input
                  aria-label={`New name for ${segment.name}`}
                  autoFocus
                  className="h-8 rounded-lg border border-input bg-background px-2 text-[13px]"
                  maxLength={60}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") void rename(segment._id);
                    if (event.key === "Escape") setEditing(null);
                  }}
                  value={draft}
                />
                <Button
                  className="h-8 px-3"
                  disabled={busy || !draft.trim()}
                  onClick={() => rename(segment._id)}
                  type="button"
                >
                  Save
                </Button>
                <Button
                  className="h-8 px-2"
                  onClick={() => setEditing(null)}
                  type="button"
                  variant="ghost"
                >
                  Cancel
                </Button>
              </li>
            ) : (
              <li key={segment._id}>
                <button
                  className="rounded-full border border-border bg-muted/40 px-3 py-1 text-[13px] font-medium hover:bg-muted"
                  onClick={() => {
                    setEditing(segment._id);
                    setDraft(segment.name);
                  }}
                  title="Rename"
                  type="button"
                >
                  {segment.name}
                </button>
              </li>
            ),
          )}
        </ul>
      ) : (
        <p className="mb-4 text-sm text-muted-foreground">
          No segments yet. Until you add some, everyone works across the whole
          firm on the projects they are on.
        </p>
      )}
      <form className="flex flex-wrap items-center gap-2" onSubmit={add}>
        <input
          aria-label="New segment name"
          className={`${inputClass} mt-0 max-w-xs`}
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
          placeholder="Segment name"
          required
          value={name}
        />
        <Button
          className="h-10 gap-2 px-4"
          disabled={busy}
          pending={busy}
          type="submit"
        >
          <Plus aria-hidden="true" className="size-4" />
          Add segment
        </Button>
      </form>
      {error ? (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </Panel>
  );
}

/** Which segments a person belongs to: a compact multi-select. */
export function SegmentPicker({
  label,
  segments,
  value,
  disabled,
  onChange,
}: {
  label: string;
  segments: Segment[];
  value: Id<"segments">[];
  disabled?: boolean;
  onChange: (segmentIds: Id<"segments">[]) => void;
}) {
  const live = segments.filter(
    (segment) => !segment.archived || value.includes(segment._id),
  );
  if (!live.length) return null;
  const names = live
    .filter((segment) => value.includes(segment._id))
    .map((segment) => segment.name);
  return (
    <details className="relative">
      <summary
        aria-label={`Segments for ${label}`}
        className="flex h-9 cursor-pointer list-none items-center gap-1 rounded-lg border border-input bg-background px-2 text-[13px] [&::-webkit-details-marker]:hidden"
      >
        <span className="max-w-40 truncate">
          {names.length ? names.join(", ") : "No segment"}
        </span>
        <ChevronDown aria-hidden="true" className="size-3.5 opacity-60" />
      </summary>
      <div className="absolute right-0 z-20 mt-1 min-w-48 rounded-lg border border-border bg-popover p-2 shadow-lg">
        {live.map((segment) => (
          <label
            className="flex items-center gap-2 rounded px-2 py-1.5 text-[13px] hover:bg-muted"
            key={segment._id}
          >
            <input
              checked={value.includes(segment._id)}
              disabled={disabled}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...value, segment._id]
                    : value.filter((id) => id !== segment._id),
                )
              }
              type="checkbox"
            />
            {segment.name}
          </label>
        ))}
      </div>
    </details>
  );
}
