"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { CalendarDays, Check, Plus } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  builtInKinds,
  kindLabels,
  milestoneTypeName,
  type MilestoneKind,
} from "./milestone-phase";
import { errorMessage, inputClass, type ProjectScope } from "./project-page";

// The timeline bar on the project Overview: milestones (permit, tender, IFC
// and similar) on one date axis. Deliverable due dates are
// listed under "Coming up" instead, because there are too many for a bar.

export type MilestoneData = FunctionReturnType<
  typeof api.projectMilestones.list
>;
type Milestone = MilestoneData["milestones"][number];
type StageOption = { _id: Id<"projectStages">; name: string };

const DAY = 86_400_000;
const dateFormat = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
});
const longDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const asTime = (day: string) => new Date(`${day}T00:00:00Z`).getTime();
const short = (day: string) => dateFormat.format(new Date(`${day}T00:00:00`));
export const longDay = (day: string) =>
  longDate.format(new Date(`${day}T00:00:00`));

type Marker = {
  key: string;
  time: number;
  date: string;
  label: string;
  type: "milestone" | "visit";
  state: "done" | "missed" | "planned";
  milestone?: Milestone;
};

export function markerState(
  milestone: Pick<Milestone, "status" | "date">,
  today: string,
) {
  return milestone.status === "done"
    ? ("done" as const)
    : milestone.date < today
      ? ("missed" as const)
      : ("planned" as const);
}

export function ProjectTimeline({
  scope,
  data,
  stages,
  today,
}: {
  scope: ProjectScope;
  data: MilestoneData | undefined;
  stages: StageOption[];
  today: string;
}) {
  const [selected, setSelected] = useState<Id<"projectMilestones"> | null>(
    null,
  );
  const [editing, setEditing] = useState<Milestone | "new" | null>(null);

  const markers: Marker[] = data
    ? [
        ...data.milestones.map((m): Marker => ({
          key: m._id,
          time: asTime(m.date),
          date: m.date,
          label: m.title,
          type: "milestone",
          state: markerState(m, today),
          milestone: m,
        })),
      ].sort((a, b) => a.time - b.time)
    : [];

  const chosen = markers.find((m) => m.milestone?._id === selected)?.milestone;

  return (
    <section
      aria-label="Project timeline"
      className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)] sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
            Timeline
          </h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Permit, tender, IFC and other key dates. Click one for details.
          </p>
        </div>
        {data?.canManage ? (
          <Button
            onClick={() => setEditing("new")}
            size="sm"
            type="button"
            variant="outline"
          >
            <Plus aria-hidden="true" />
            Milestone
          </Button>
        ) : null}
      </div>

      {data === undefined ? (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          Loading timeline…
        </p>
      ) : markers.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
          <div className="h-px w-full border-t border-dashed border-border" />
          <p className="mt-4">
            No deadlines yet. Add the milestones this project is working to:
            permit, tender, IFC, client reviews.
          </p>
        </div>
      ) : (
        <TimelineRail
          markers={markers}
          onSelect={(id) => setSelected(selected === id ? null : id)}
          selected={selected}
          today={today}
        />
      )}

      {chosen ? (
        <MilestoneDetail
          canManage={data?.canManage ?? false}
          milestone={chosen}
          onEdit={() => setEditing(chosen)}
          scope={scope}
          today={today}
        />
      ) : null}

      <MilestoneDialog
        customTypes={data?.customTypes ?? []}
        editing={editing}
        onClose={() => setEditing(null)}
        scope={scope}
        stages={stages}
      />
    </section>
  );
}

// Month ticks sit on UTC midnights, so format them in UTC or users west of
// UTC see every label one month early (Jan 1 shows as "Dec").
const monthFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  timeZone: "UTC",
});

const LABEL_H = 54; // px: up to two title lines plus the date line
const STEM = 14; // px: leader line between a label and the axis
const MAX_LABEL = 168; // px
const MIN_LABEL = 100; // px: closer than this on one side, labels group

/**
 * One date axis through the middle. Milestones take turns above and below
 * it at one fixed distance each, labels centred on their dots. A label is
 * only as wide as the room to its neighbours on the same side (the full
 * title is in the tooltip and the detail panel), so nothing overlaps.
 */
function TimelineRail({
  markers,
  today,
  selected,
  onSelect,
}: {
  markers: Marker[];
  today: string;
  selected: Id<"projectMilestones"> | null;
  onSelect: (id: Id<"projectMilestones">) => void;
}) {
  const railRef = useRef<HTMLOListElement>(null);
  const [width, setWidth] = useState(900);
  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const todayTime = asTime(today);
  const times = [...markers.map((m) => m.time), todayTime];
  const span = Math.max(...times) - Math.min(...times);
  const pad = Math.max(7 * DAY, span * 0.06);
  const start = Math.min(...times) - pad;
  const end = Math.max(...times) + pad;
  const xOf = (time: number) => ((time - start) / (end - start)) * width;

  const placed = markers
    .filter((m) => m.type === "milestone")
    .map((m, index) => ({
      ...m,
      x: xOf(m.time),
      above: index % 2 === 0,
    }));
  // Per side, markers closer than MIN_LABEL share one label ("3 milestones").
  type Group = { lead: (typeof placed)[number]; members: typeof placed };
  const groups: Group[] = [];
  for (const above of [true, false]) {
    let current: Group | null = null;
    for (const m of placed.filter((o) => o.above === above)) {
      if (current && m.x - current.lead.x < MIN_LABEL) current.members.push(m);
      else {
        current = { lead: m, members: [m] };
        groups.push(current);
      }
    }
  }
  const centred = groups.map((group) => {
    const xs = group.members.map((m) => m.x);
    return { ...group, x: (Math.min(...xs) + Math.max(...xs)) / 2 };
  });
  const laid = centred.map((group) => {
    const gap = Math.min(
      ...centred
        .filter((o) => o !== group && o.lead.above === group.lead.above)
        .map((o) => Math.abs(o.x - group.x)),
      Number.POSITIVE_INFINITY,
    );
    const w = Math.max(MIN_LABEL - 8, Math.min(MAX_LABEL, gap - 8));
    const left = Math.min(Math.max(group.x - w / 2, 0), width - w);
    return { ...group, w, left };
  });

  const axis = LABEL_H + STEM + 2;
  const belowTop = axis + STEM;
  const monthsTop = belowTop + LABEL_H + 12;
  const height = monthsTop + 22;

  const months: { time: number; label: string }[] = [];
  const cursor = new Date(start);
  cursor.setUTCDate(1);
  cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  while (cursor.getTime() < end) {
    months.push({
      time: cursor.getTime(),
      label:
        cursor.getUTCMonth() === 0
          ? `${monthFormat.format(cursor)} ${cursor.getUTCFullYear()}`
          : monthFormat.format(cursor),
    });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  const todayX = xOf(todayTime);
  const todayPct = Math.min(100, Math.max(0, (todayX / width) * 100));

  return (
    <div className="relative mt-5">
      {/* Phones: the rail is wider than the card, so say it scrolls. */}
      <p className="mb-2 text-xs text-muted-foreground sm:hidden">
        Swipe sideways for more dates.
      </p>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-6 right-0 bottom-0 z-20 w-8 bg-gradient-to-l from-card to-transparent sm:hidden"
      />
      <div className="overflow-x-auto pb-1">
        <ol
          aria-label="Milestones in date order"
          className="relative min-w-[680px]"
          ref={railRef}
          style={{ height }}
        >
          {/* axis with elapsed time filled, small month ticks */}
          <li
            aria-hidden="true"
            className="absolute inset-x-0 h-1 -translate-y-1/2 rounded-full bg-secondary"
            style={{ top: axis }}
          >
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-primary/25"
              style={{ width: `${todayPct}%` }}
            />
          </li>
          {months.map((month) => (
            <li
              aria-hidden="true"
              className="absolute"
              key={month.time}
              style={{ left: xOf(month.time), top: 0 }}
            >
              <span
                className="absolute w-px bg-border"
                style={{ top: axis + 4, height: 5 }}
              />
              <span
                className={cn(
                  "readout absolute -translate-x-1/2 text-xs whitespace-nowrap text-muted-foreground",
                  // The Today tag takes this slot.
                  Math.abs(xOf(month.time) - todayX) < 36 && "invisible",
                )}
                style={{ top: monthsTop }}
              >
                {month.label}
              </span>
            </li>
          ))}
          {/* today: a small dot on the axis, its tag in the month row */}
          <li
            aria-label={`Today, ${longDay(today)}`}
            className="absolute"
            style={{ left: todayX, top: 0 }}
          >
            <span
              aria-hidden="true"
              className="absolute block size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-2 ring-card"
              style={{ top: axis }}
            />
            <span
              className="absolute -translate-x-1/2 rounded-sm bg-primary/10 px-1.5 text-xs font-semibold whitespace-nowrap text-primary"
              style={{ top: monthsTop }}
            >
              Today
            </span>
          </li>

          {placed.map((marker) => {
            const active = marker.milestone?._id === selected;
            const dot =
              marker.state === "done"
                ? "bg-emerald-600 border-emerald-600 text-white"
                : marker.state === "missed"
                  ? "bg-card border-destructive"
                  : "bg-card border-primary";
            return (
              <li className="absolute top-0 left-0" key={marker.key}>
                <button
                  aria-label={`${marker.label}, ${longDay(marker.date)}, ${marker.state === "missed" ? "date passed, not done" : marker.state}`}
                  aria-pressed={active}
                  className={cn(
                    "absolute z-10 grid size-3.5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 pointer-coarse:after:absolute pointer-coarse:after:size-8 pointer-coarse:after:content-['']",
                    dot,
                    active && "ring-4 ring-primary/20",
                  )}
                  onClick={() => onSelect(marker.milestone!._id)}
                  style={{ left: marker.x, top: axis }}
                  title={`${marker.label}, ${short(marker.date)}`}
                  type="button"
                >
                  {marker.state === "done" ? (
                    <Check aria-hidden="true" className="size-2.5" />
                  ) : null}
                </button>
              </li>
            );
          })}
          {laid.map((group) => {
            const lead = group.lead;
            const many = group.members.length > 1;
            const first = group.members[0];
            const last = group.members.at(-1)!;
            const active = group.members.some(
              (m) => m.milestone?._id === selected,
            );
            const state = many
              ? group.members.some((m) => m.state === "missed")
                ? "missed"
                : "planned"
              : lead.state;
            return (
              <li
                aria-hidden="true"
                className="absolute top-0 left-0"
                key={`label-${lead.key}`}
              >
                <span
                  className="absolute w-px bg-border"
                  style={{
                    left: group.x,
                    top: lead.above ? LABEL_H + 2 : axis + 2,
                    height: STEM - 2,
                  }}
                />
                <button
                  className={cn(
                    "absolute flex flex-col items-center rounded-md px-1 text-center transition-colors hover:bg-secondary",
                    lead.above ? "justify-end pb-0.5" : "justify-start pt-0.5",
                    active && "bg-secondary",
                  )}
                  onClick={() => onSelect(lead.milestone!._id)}
                  style={{
                    left: group.left,
                    width: group.w,
                    top: lead.above ? 0 : axis + STEM,
                    height: LABEL_H,
                  }}
                  tabIndex={-1}
                  title={group.members.map((m) => m.label).join(", ")}
                  type="button"
                >
                  <span
                    className={cn(
                      "line-clamp-2 max-w-full text-[13px] leading-[17px] font-medium",
                      state === "missed" && "text-destructive",
                      state === "done" && "text-muted-foreground",
                    )}
                  >
                    {many ? `${group.members.length} milestones` : lead.label}
                  </span>
                  <span className="readout block max-w-full truncate text-xs leading-4 text-muted-foreground">
                    {many
                      ? `${short(first.date)} – ${short(last.date)}`
                      : short(lead.date)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border-2 border-primary bg-card" />
          Planned
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-emerald-600" />
          Done
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border-2 border-destructive bg-card" />
          Overdue
        </span>
      </div>
    </div>
  );
}

function MilestoneDetail({
  scope,
  milestone,
  today,
  onEdit,
  canManage,
}: {
  canManage: boolean;
  scope: ProjectScope;
  milestone: Milestone;
  today: string;
  onEdit: () => void;
}) {
  const setStatus = useMutation(api.projectMilestones.setStatus);
  const [error, setError] = useState<string | null>(null);
  const state = markerState(milestone, today);

  async function toggle() {
    setError(null);
    try {
      await setStatus({
        ...scope,
        milestoneId: milestone._id,
        status: milestone.status === "done" ? "planned" : "done",
        doneDate: milestone.status === "done" ? undefined : today,
      });
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-3 text-sm">
      <div className="min-w-0">
        <p className="font-medium">
          {milestone.title}{" "}
          <span className="font-normal text-muted-foreground">
            · {milestoneTypeName(milestone)}
          </span>
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {state === "done"
            ? `Done${milestone.doneDate ? ` ${longDay(milestone.doneDate)}` : ""} (planned ${longDay(milestone.date)})`
            : state === "missed"
              ? `Planned ${longDay(milestone.date)}: date passed and not marked done`
              : `Planned ${longDay(milestone.date)}`}
          {milestone.stageName ? ` · ${milestone.stageName}` : ""}
          {milestone.dateMoves > 0
            ? ` · date moved ${milestone.dateMoves} time${milestone.dateMoves === 1 ? "" : "s"}`
            : ""}
        </p>
        {error ? (
          <p className="mt-1 text-xs text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      {canManage ? (
        <div className="flex gap-2">
          <Button onClick={toggle} size="sm" type="button" variant="outline">
            {milestone.status === "done" ? "Reopen" : "Mark done"}
          </Button>
          <Button onClick={onEdit} size="sm" type="button" variant="ghost">
            Edit
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function MilestoneDialog({
  scope,
  stages,
  customTypes,
  editing,
  onClose,
}: {
  customTypes: string[];
  scope: ProjectScope;
  stages: StageOption[];
  editing: Milestone | "new" | null;
  onClose: () => void;
}) {
  const create = useMutation(api.projectMilestones.create);
  const update = useMutation(api.projectMilestones.update);
  const setStatus = useMutation(api.projectMilestones.setStatus);
  const dialog = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [typeChoice, setTypeChoice] = useState("permit");
  const [lastEditing, setLastEditing] = useState<typeof editing>(null);

  // Open the dialog when a milestone (or "new") is chosen, reset its fields.
  if (editing !== lastEditing) {
    setLastEditing(editing);
    setError(null);
    setDate(editing && editing !== "new" ? editing.date : "");
    setTypeChoice(
      editing && editing !== "new"
        ? editing.kind === "custom"
          ? `custom:${editing.customLabel ?? ""}`
          : editing.kind
        : "permit",
    );
  }
  const existing = editing && editing !== "new" ? editing : null;
  const open = editing !== null;
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "");
    const stageId = (value("stageId") || undefined) as
      Id<"projectStages"> | undefined;
    const chosenType =
      typeChoice === "__new"
        ? { kind: "custom" as const, customLabel: value("newType") }
        : typeChoice.startsWith("custom:")
          ? {
              kind: "custom" as const,
              customLabel: typeChoice.slice("custom:".length),
            }
          : { kind: typeChoice as MilestoneKind, customLabel: undefined };
    setSaving(true);
    setError(null);
    try {
      if (existing)
        await update({
          ...scope,
          milestoneId: existing._id,
          ...chosenType,
          title: value("title"),
          date: value("date"),
          stageId: stageId ?? null,
          reason: value("reason") || undefined,
        });
      else
        await create({
          ...scope,
          ...chosenType,
          title: value("title"),
          date: value("date"),
          stageId,
        });
      onClose();
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : "";
      setError(
        reason.includes("REASON_REQUIRED")
          ? "Add a short reason for moving the date."
          : errorMessage(cause),
      );
    } finally {
      setSaving(false);
    }
  }

  async function cancelMilestone(form: HTMLFormElement | null) {
    if (!existing || !form) return;
    const reason = String(new FormData(form).get("reason") ?? "");
    setSaving(true);
    setError(null);
    try {
      await setStatus({
        ...scope,
        milestoneId: existing._id,
        status: "cancelled",
        reason: reason || undefined,
      });
      onClose();
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : "";
      setError(
        text.includes("REASON_REQUIRED")
          ? "Add a short reason for removing this milestone."
          : errorMessage(cause),
      );
    } finally {
      setSaving(false);
    }
  }

  const moved = existing ? date !== existing.date : false;

  return (
    <dialog
      aria-labelledby="milestone-dialog-title"
      className="motion-modal m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl border border-border bg-card p-0 text-foreground shadow-[var(--shadow-1)] backdrop:bg-black/40"
      onClose={onClose}
      ref={dialog}
    >
      {open ? (
        <form
          className="space-y-4 p-6"
          key={existing?._id ?? "new"}
          onSubmit={handleSubmit}
        >
          <div>
            <h2
              className="flex items-center gap-2 text-lg font-semibold"
              id="milestone-dialog-title"
            >
              <CalendarDays aria-hidden="true" className="size-4" />
              {existing ? "Edit milestone" : "Add a milestone"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              A deadline the project is working to. It does not move any other
              date.
            </p>
          </div>
          <label className="block text-sm font-medium">
            Type
            <select
              className={inputClass}
              onChange={(event) => setTypeChoice(event.target.value)}
              value={typeChoice}
            >
              {builtInKinds.map((kind) => (
                <option key={kind} value={kind}>
                  {kindLabels[kind]}
                </option>
              ))}
              {customTypes.map((name) => (
                <option key={name} value={`custom:${name}`}>
                  {name}
                </option>
              ))}
              <option value="__new">Add a new type…</option>
            </select>
          </label>
          {typeChoice === "__new" ? (
            <label className="block text-sm font-medium">
              New type name
              <input
                className={inputClass}
                maxLength={40}
                name="newType"
                placeholder="Fire authority review"
                required
              />
              <span className="mt-1 block text-xs font-normal text-muted-foreground">
                Saved for this project so you can pick it again.
              </span>
            </label>
          ) : null}
          <label className="block text-sm font-medium">
            Name
            <input
              className={inputClass}
              defaultValue={existing?.title ?? ""}
              maxLength={120}
              name="title"
              placeholder="Building permit submission"
              required
            />
          </label>
          <label className="block text-sm font-medium">
            Date
            <input
              className={inputClass}
              name="date"
              onChange={(event) => setDate(event.target.value)}
              required
              type="date"
              value={date}
            />
          </label>
          {stages.length > 0 ? (
            <label className="block text-sm font-medium">
              Design stage (optional)
              <select
                className={inputClass}
                defaultValue={existing?.stageId ?? ""}
                name="stageId"
              >
                <option value="">Not linked to a stage</option>
                {stages.map((stage) => (
                  <option key={stage._id} value={stage._id}>
                    {stage.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {existing ? (
            <label className="block text-sm font-medium">
              {moved
                ? "Reason for moving the date"
                : "Reason (needed to move the date or remove)"}
              <input
                className={inputClass}
                maxLength={300}
                name="reason"
                placeholder="Client review ran late"
                required={moved}
              />
            </label>
          ) : null}
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {existing ? (
              <Button
                disabled={saving}
                onClick={(event) => cancelMilestone(event.currentTarget.form)}
                type="button"
                variant="destructive"
              >
                Remove
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button onClick={onClose} type="button" variant="ghost">
                Cancel
              </Button>
              <Button disabled={saving} pending={saving} type="submit">
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </form>
      ) : null}
    </dialog>
  );
}

export function useMilestones(scope: ProjectScope) {
  return useQuery(api.projectMilestones.list, scope);
}
