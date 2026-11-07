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

// The timeline bar on the project home: milestones (permit, tender, IFC and
// similar) and planned site visits on one date axis. Deliverable due dates are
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
        ...data.visits.map((visit): Marker => ({
          key: visit._id,
          time: asTime(visit.plannedDate),
          date: visit.plannedDate,
          label: visit.title,
          type: "visit",
          state: visit.plannedDate < today ? "done" : "planned",
        })),
      ].sort((a, b) => a.time - b.time)
    : [];

  const todayTime = asTime(today);
  const times = [...markers.map((m) => m.time), todayTime];
  const pad = 10 * DAY;
  const start = Math.min(...times) - pad;
  const end = Math.max(...times) + pad;
  const pos = (time: number) => ((time - start) / (end - start)) * 100;
  const chosen = markers.find((m) => m.milestone?._id === selected)?.milestone;

  return (
    <section
      aria-label="Project timeline"
      className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Timeline
        </h2>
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
            permit, tender, IFC, client reviews. Planned site visits show here
            too.
          </p>
        </div>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <ol
            aria-label="Milestones and planned visits in date order"
            className="relative mx-6 my-2 h-44 min-w-[640px]"
          >
            <li
              aria-hidden="true"
              className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded bg-border"
            />
            <li
              aria-label={`Today, ${longDay(today)}`}
              className="absolute top-0 bottom-0 w-px bg-primary/60"
              style={{ left: `${pos(todayTime)}%` }}
            >
              <span className="absolute -top-0.5 left-1 text-[10px] font-semibold text-primary">
                Today
              </span>
            </li>
            {markers.map((marker, index) => {
              // Labels take four slots (near above, near below, far above, far below)
              // so neighbouring milestones do not print over each other.
              const slot = index % 4;
              const above = slot % 2 === 0;
              const far = slot >= 2;
              const active = marker.milestone?._id === selected;
              const tone =
                marker.state === "done"
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : marker.state === "missed"
                    ? "border-destructive bg-card text-destructive"
                    : "border-primary bg-card text-primary";
              const body = (
                <>
                  <span
                    className={cn(
                      "grid size-5 place-items-center border-2",
                      marker.type === "milestone"
                        ? "rotate-45 rounded-[3px]"
                        : "rounded-full",
                      tone,
                      active && "ring-2 ring-primary/40",
                    )}
                  >
                    {marker.state === "done" ? (
                      <Check
                        aria-hidden="true"
                        className={cn(
                          "size-3",
                          marker.type === "milestone" && "-rotate-45",
                        )}
                      />
                    ) : null}
                  </span>
                  {far ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute left-1/2 h-10 w-px -translate-x-1/2 bg-border",
                        above ? "bottom-full" : "top-full",
                      )}
                    />
                  ) : null}
                  <span
                    className={cn(
                      "pointer-events-none absolute w-32 -translate-x-1/2 text-center text-[11px] leading-tight",
                      above
                        ? far
                          ? "bottom-full mb-12"
                          : "bottom-full mb-2"
                        : far
                          ? "top-full mt-12"
                          : "top-full mt-2",
                      marker.state === "missed" && "text-destructive",
                    )}
                    style={{ left: "50%" }}
                  >
                    <span className="block font-medium">{marker.label}</span>
                    <span className="block text-muted-foreground">
                      {short(marker.date)}
                      {marker.type === "visit" ? " · visit" : ""}
                    </span>
                  </span>
                </>
              );
              const style = {
                left: `${pos(marker.time)}%`,
                top: "50%",
              };
              const common = "absolute -translate-x-1/2 -translate-y-1/2";
              return marker.milestone ? (
                <li key={marker.key} style={style} className={common}>
                  <button
                    aria-label={`${marker.label}, ${longDay(marker.date)}, ${marker.state === "missed" ? "date passed, not done" : marker.state}`}
                    aria-pressed={active}
                    className="relative block"
                    onClick={() =>
                      setSelected(active ? null : marker.milestone!._id)
                    }
                    type="button"
                  >
                    {body}
                  </button>
                </li>
              ) : (
                <li
                  aria-label={`Site visit ${marker.label}, ${longDay(marker.date)}`}
                  className={cn(common, "relative")}
                  key={marker.key}
                  style={style}
                >
                  {body}
                </li>
              );
            })}
          </ol>
        </div>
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
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl border border-border bg-card p-0 text-foreground shadow-[var(--shadow-1)] backdrop:bg-black/40"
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
              <Button disabled={saving} type="submit">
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
