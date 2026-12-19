"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Lock, LockOpen, Pencil, Users } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../../../../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { formatDate } from "@/lib/format";
import { errorMessage, inputClass, type ProjectScope } from "./project-page";
import { ProjectPeople } from "./project-people";

const statusLabels = {
  active: "Active",
  on_hold: "On hold",
  closed: "Closed",
} as const;
const chip = "rounded-sm border px-2.5 py-1 font-semibold";

/**
 * Top of every project screen: name, number, site, whether the record is
 * baselined, and the people on the project. It stays the same on every tab.
 */
export function ProjectHeader({ scope }: { scope: ProjectScope }) {
  const details = useQuery(api.projectDetails.get, scope);
  const [editing, setEditing] = useState(false);
  const [people, setPeople] = useState(false);
  const [baseline, setBaseline] = useState(false);

  if (details === undefined)
    return (
      <header
        aria-busy="true"
        className="h-[118px] rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]"
      />
    );

  return (
    <header className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]">
      <div className="relative flex min-h-[116px] flex-col gap-4 p-5 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-muted-foreground">
            {details.number ? `${details.number} · ` : ""}
            {details.siteName}
          </p>
          <h1 className="mt-0.5 truncate text-[1.6rem] leading-tight font-semibold tracking-[-0.035em] sm:text-[1.85rem]">
            {details.name}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            {details.baseline ? (
              <span
                className={`${chip} border-primary/30 bg-primary/10 text-primary`}
                title={`Baselined by ${details.baseline.byLabel}. Changes now go through review.`}
              >
                {details.baseline.label} baseline ·{" "}
                {formatDate(details.baseline.at)}
              </span>
            ) : (
              <span
                className={`${chip} border-border bg-muted text-muted-foreground`}
                title="Equipment details and values are edited directly until the record is baselined."
              >
                Not baselined
              </span>
            )}
            {!details.canEdit ? (
              <span
                className={`${chip} border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200`}
                title="You can read this project. A Segment Lead can put you on it so you can make changes."
              >
                View only
              </span>
            ) : null}
            {details.segment ? (
              <span
                className={`${chip} border-border bg-muted text-muted-foreground`}
              >
                {details.segment}
              </span>
            ) : null}
            {details.status !== "active" ? (
              <span
                className={`${chip} border-border bg-muted text-muted-foreground`}
              >
                {statusLabels[details.status]}
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            onClick={() => setPeople(true)}
            size="sm"
            type="button"
            variant="outline"
          >
            <Users aria-hidden="true" />
            People
          </Button>
          {details.canReview ? (
            <Button
              onClick={() => setBaseline(true)}
              size="sm"
              type="button"
              variant="outline"
            >
              {details.baseline ? (
                <LockOpen aria-hidden="true" />
              ) : (
                <Lock aria-hidden="true" />
              )}
              {details.baseline ? "Lift baseline" : "Baseline record"}
            </Button>
          ) : null}
          {details.canManage ? (
            <Button
              onClick={() => setEditing(true)}
              size="sm"
              type="button"
              variant="outline"
            >
              <Pencil aria-hidden="true" />
              Edit details
            </Button>
          ) : null}
        </div>
      </div>
      {details.canManage ? (
        <DetailsDialog
          details={details}
          onClose={() => setEditing(false)}
          open={editing}
          scope={scope}
        />
      ) : null}
      <Modal
        onClose={() => setPeople(false)}
        open={people}
        title="People on this project"
        wide
      >
        <ProjectPeople scope={scope} />
      </Modal>
      {details.canReview ? (
        <BaselineDialog
          baselined={Boolean(details.baseline)}
          onClose={() => setBaseline(false)}
          open={baseline}
          scope={scope}
        />
      ) : null}
    </header>
  );
}

/**
 * Baseline (decision 21): before it, equipment details and values are edited
 * directly. After it, every change is a proposal an approver decides.
 */
function BaselineDialog({
  scope,
  baselined,
  open,
  onClose,
}: {
  scope: ProjectScope;
  baselined: boolean;
  open: boolean;
  onClose: () => void;
}) {
  const setBaseline = useMutation(api.projectDetails.setBaseline);
  const [label, setLabel] = useState("IFC");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setSaving(true);
    setError(null);
    try {
      await setBaseline({ ...scope, locked: !baselined, label });
      onClose();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      description={
        baselined
          ? "People who can edit the project will change equipment details and values directly again, without review."
          : "From now on, every change to equipment details or values is a proposal that a Lead Engineer, Segment Lead or Enterprise member approves."
      }
      onClose={onClose}
      open={open}
      title={baselined ? "Lift the baseline?" : "Baseline the record"}
    >
      {!baselined ? (
        <label className="block text-sm font-medium">
          Baseline name
          <input
            className={inputClass}
            maxLength={40}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="IFC"
            value={label}
          />
        </label>
      ) : null}
      {error ? (
        <p className="mt-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="ghost">
          Cancel
        </Button>
        <Button
          disabled={saving}
          onClick={() => void confirm()}
          pending={saving}
          type="button"
        >
          {baselined ? "Lift baseline" : "Baseline record"}
        </Button>
      </div>
    </Modal>
  );
}

type Details = FunctionReturnType<typeof api.projectDetails.get>;

function DetailsDialog({
  scope,
  details,
  open,
  onClose,
}: {
  scope: ProjectScope;
  details: Details;
  open: boolean;
  onClose: () => void;
}) {
  const update = useMutation(api.projectDetails.update);
  const dialog = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    setSaving(true);
    setError(null);
    try {
      await update({
        ...scope,
        name: value("name"),
        siteName: value("siteName"),
        number: value("number"),
        status: value("status") as keyof typeof statusLabels,
      });
      onClose();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      aria-labelledby="details-dialog-title"
      className="motion-modal m-auto max-h-[90vh] w-[min(34rem,calc(100vw-2rem))] rounded-2xl border border-border bg-card p-0 text-foreground shadow-[var(--shadow-1)] backdrop:bg-black/40"
      onClose={onClose}
      ref={dialog}
    >
      {open ? (
        <form className="space-y-4 p-6" onSubmit={handleSubmit}>
          <h2 className="text-lg font-semibold" id="details-dialog-title">
            Project details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Project name
              <input
                className={inputClass}
                defaultValue={details.name}
                maxLength={120}
                name="name"
                required
              />
            </label>
            <label className="block text-sm font-medium">
              Project number
              <input
                className={inputClass}
                defaultValue={details.number ?? ""}
                maxLength={40}
                name="number"
                placeholder="P-2041"
              />
            </label>
            <label className="block text-sm font-medium">
              Site
              <input
                className={inputClass}
                defaultValue={details.siteName}
                maxLength={160}
                name="siteName"
                required
              />
            </label>
            <label className="block text-sm font-medium">
              Status
              <select
                className={inputClass}
                defaultValue={details.status}
                name="status"
              >
                {Object.entries(statusLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button onClick={onClose} type="button" variant="ghost">
              Cancel
            </Button>
            <Button disabled={saving} pending={saving} type="submit">
              {saving ? "Saving…" : "Save details"}
            </Button>
          </div>
        </form>
      ) : null}
    </dialog>
  );
}
