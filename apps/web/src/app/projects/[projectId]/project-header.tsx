"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Pencil } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../../../../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { currentPhase } from "./milestone-phase";
import { errorMessage, inputClass, type ProjectScope } from "./project-page";
import { longDay } from "./project-timeline";
import { SiteVisitButton } from "./site-visit-button";

const statusLabels = {
  active: "Active",
  on_hold: "On hold",
  closed: "Closed",
} as const;
const MAX_BANNER_BYTES = 5 * 1024 * 1024;

/**
 * Top of every project screen: name, number, an optional banner image
 * (such as a rendering) and the phase the milestones put the project in.
 * It stays the same on every tab. Site visits are only a small button here.
 */
export function ProjectHeader({ scope }: { scope: ProjectScope }) {
  const details = useQuery(api.projectDetails.get, scope);
  const milestones = useQuery(api.projectMilestones.list, scope);
  const [editing, setEditing] = useState(false);

  if (details === undefined)
    return (
      <header
        aria-busy="true"
        className="h-[118px] rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]"
      />
    );

  const phase = milestones ? currentPhase(milestones.milestones) : undefined;
  const banner = details.bannerUrl;
  const light = Boolean(banner);

  return (
    <header
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]",
        banner && "text-white",
      )}
    >
      {banner ? (
        <>
          {/* A rendering supplied by the project leader. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt=""
            className="absolute inset-0 size-full object-cover"
            src={banner}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/50 to-black/20" />
        </>
      ) : null}
      <div className="relative flex min-h-[116px] flex-col gap-4 p-5 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p
            className={cn(
              "text-[13px] font-medium",
              light ? "text-white/80" : "text-muted-foreground",
            )}
          >
            {details.number ? `${details.number} · ` : ""}
            {details.siteName}
          </p>
          <h1
            className="mt-0.5 truncate text-[1.6rem] leading-tight font-semibold tracking-[-0.035em] sm:text-[1.85rem]"
            title={details.description}
          >
            {details.name}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            {!details.canEdit ? (
              <span
                className={cn(
                  "rounded-full border px-2.5 py-1 font-semibold",
                  light
                    ? "border-white/40 bg-white/15"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200",
                )}
                title="You can read this project. A Segment Lead can put you on it so you can make changes."
              >
                View only
              </span>
            ) : null}
            {details.segment ? (
              <span
                className={cn(
                  "rounded-full border px-2.5 py-1 font-semibold",
                  light
                    ? "border-white/40 bg-white/15"
                    : "border-border bg-muted text-muted-foreground",
                )}
              >
                {details.segment}
              </span>
            ) : null}
            {phase ? (
              <span
                className={cn(
                  "rounded-full border px-2.5 py-1 font-semibold",
                  light
                    ? "border-white/40 bg-white/15"
                    : "border-primary/30 bg-primary/10 text-primary",
                )}
              >
                {phase.label}
              </span>
            ) : null}
            {details.status !== "active" ? (
              <span
                className={cn(
                  "rounded-full border px-2.5 py-1 font-semibold",
                  light
                    ? "border-white/40 bg-white/15"
                    : "border-border bg-muted text-muted-foreground",
                )}
              >
                {statusLabels[details.status]}
              </span>
            ) : null}
            {phase?.next ? (
              <span
                className={light ? "text-white/80" : "text-muted-foreground"}
              >
                Next deadline: {phase.next.title}, {longDay(phase.next.date)}
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {details.canEdit ? <SiteVisitButton scope={scope} /> : null}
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
    </header>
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
  const uploadUrl = useMutation(api.projectDetails.generateBannerUploadUrl);
  const setBanner = useMutation(api.projectDetails.setBanner);
  const removeBanner = useMutation(api.projectDetails.removeBanner);
  const dialog = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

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
        description: value("description"),
        status: value("status") as keyof typeof statusLabels,
        customMilestoneTypes: value("types")
          .split(/[\n,]/)
          .map((item) => item.trim())
          .filter(Boolean),
      });
      onClose();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  async function handleBanner(file: File | undefined) {
    if (!file) return;
    setBannerError(null);
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setBannerError("Choose a PNG, JPEG or WebP image.");
      return;
    }
    if (file.size > MAX_BANNER_BYTES) {
      setBannerError("That image is over 5 MB. Choose a smaller one.");
      return;
    }
    setSaving(true);
    try {
      const url = await uploadUrl(scope);
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!response.ok) throw new Error("upload");
      const { storageId } = (await response.json()) as { storageId: never };
      await setBanner({ ...scope, storageId });
    } catch {
      setBannerError("We couldn’t upload that image. Try again.");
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
          <label className="block text-sm font-medium">
            Brief description
            <textarea
              className={inputClass}
              defaultValue={details.description ?? ""}
              maxLength={500}
              name="description"
              rows={3}
            />
          </label>
          <label className="block text-sm font-medium">
            Project-specific milestone types
            <textarea
              className={inputClass}
              defaultValue={details.customMilestoneTypes.join("\n")}
              name="types"
              placeholder={"One per line, for example\nFire authority review"}
              rows={3}
            />
            <span className="mt-1 block text-xs font-normal text-muted-foreground">
              Added to Permit, Tender, IFC and the other standard types when you
              add a milestone.
            </span>
          </label>
          <div className="text-sm font-medium">
            Banner image
            <p className="mt-0.5 text-xs font-normal text-muted-foreground">
              Optional, such as a rendering. PNG, JPEG or WebP up to 5 MB. Use
              synthetic or approved images only for now.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                accept="image/png,image/jpeg,image/webp"
                aria-label="Choose banner image"
                className="text-xs font-normal"
                disabled={saving}
                onChange={(event) => {
                  void handleBanner(event.target.files?.[0]);
                  event.target.value = "";
                }}
                type="file"
              />
              {details.bannerUrl ? (
                <Button
                  disabled={saving}
                  onClick={() =>
                    removeBanner(scope).catch(() =>
                      setBannerError("Couldn’t remove the image."),
                    )
                  }
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  Remove image
                </Button>
              ) : null}
            </div>
            {bannerError ? (
              <p
                className="mt-1 text-xs font-normal text-destructive"
                role="alert"
              >
                {bannerError}
              </p>
            ) : null}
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
