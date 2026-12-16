"use client";

import { useMutation } from "convex/react";
import { CalendarPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { api } from "../../../../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { inputClass, type ProjectScope } from "./project-page";

/**
 * Small "Set up site visit" action. Site visits support the project record,
 * so this stays a secondary button rather than a section of its own.
 */
export function SiteVisitButton({ scope }: { scope: ProjectScope }) {
  const createVisit = useMutation(api.preparation.createVisit);
  const setVisitDate = useMutation(api.projectMilestones.setVisitDate);
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState("");
  const [plannedDate, setPlannedDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    dialog.current?.close();
    setTitle("");
    setPlannedDate("");
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const { visitId } = await createVisit({ ...scope, title });
      if (plannedDate)
        await setVisitDate({ ...scope, visitId, plannedDate }).catch(() => {});
      close();
      router.push(`/visits/${visitId}/prepare`);
    } catch {
      setError("We couldn’t set up that visit. Check the title and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button
        onClick={() => dialog.current?.showModal()}
        size="sm"
        type="button"
        variant="outline"
      >
        <CalendarPlus aria-hidden="true" />
        Set up site visit
      </Button>
      <dialog
        aria-labelledby="site-visit-dialog-title"
        className="motion-modal m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-border bg-card p-0 text-foreground shadow-[var(--shadow-1)] backdrop:bg-black/40"
        onClose={() => {
          setTitle("");
          setPlannedDate("");
          setError(null);
        }}
        ref={dialog}
      >
        <form className="space-y-4 p-6" onSubmit={handleSubmit}>
          <div>
            <h2 className="text-lg font-semibold" id="site-visit-dialog-title">
              Set up a site visit
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              You will lead this visit. Next you can add the equipment list to
              check on site.
            </p>
          </div>
          <label className="block text-sm font-medium">
            Visit title
            <input
              className={inputClass}
              maxLength={120}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Existing plant survey, Level 3"
              required
              value={title}
            />
          </label>
          <label className="block text-sm font-medium">
            Planned date (optional)
            <input
              className={inputClass}
              onChange={(event) => setPlannedDate(event.target.value)}
              type="date"
              value={plannedDate}
            />
          </label>
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button onClick={close} type="button" variant="ghost">
              Cancel
            </Button>
            <Button disabled={saving} pending={saving} type="submit">
              {saving ? "Setting up…" : "Set up visit"}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
