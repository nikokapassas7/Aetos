"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Check, MapPin, Pencil, X } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Modal, inputClass } from "@/components/ui/modal";
import { morphHeight } from "@/components/ui/motion";
import { Swap } from "@/components/ui/swap";
import { EquipmentLineage } from "../equipment-lineage";
import { EquipmentSpecifications } from "../equipment-specifications";

/** Matches --duration-drawer-exit in globals.css. */
const DRAWER_EXIT_MS = 180;

type Row = FunctionReturnType<
  typeof api.projectLookup.search
>["groups"][number]["rows"][number];

/**
 * Side panel for one equipment item: where it is, its values and sources,
 * proposals and history. Opens over the list so the search stays in place.
 */
export function EquipmentDrawer({
  firmId,
  projectId,
  equipmentId,
  row,
  onClose,
}: {
  firmId: Id<"firms">;
  projectId: Id<"projects">;
  equipmentId: Id<"projectEquipment">;
  row?: Row;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);
  // Close the dialog first so it can slide out, then unmount it.
  const close = () => {
    if (ref.current?.open) ref.current.close();
  };
  const finishClose = () => {
    window.setTimeout(onClose, DRAWER_EXIT_MS);
  };
  const title = row
    ? row.equipmentTag || row.equipmentType || row.description
    : "Equipment";
  const place = row
    ? [row.buildingArea, row.room, row.system].filter(Boolean).join(" · ")
    : "";
  return (
    <dialog
      aria-label={`${title} details`}
      className="motion-drawer fixed inset-y-0 right-0 left-auto m-0 h-full max-h-none w-full max-w-[44rem] border-l border-border bg-card p-0 text-foreground shadow-[var(--shadow-1)] backdrop:bg-black/35"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      onClose={finishClose}
      ref={ref}
    >
      <div className="flex h-full flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
              {row?.equipmentType ?? "Equipment"}
              {row?.discipline ? ` · ${row.discipline}` : ""}
            </p>
            <h2 className="readout mt-1 truncate text-xl font-semibold">
              {title}
            </h2>
            {place ? (
              <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted-foreground">
                <MapPin aria-hidden="true" className="size-3.5" />
                {place}
                {row?.location ? ` · ${row.location}` : ""}
              </p>
            ) : null}
            {row?.missingFields.length ? (
              <p className="mt-1 text-[13px] text-warning">
                Missing: {row.missingFields.join(", ")}
              </p>
            ) : null}
          </div>
          <button
            aria-label="Close"
            autoFocus
            className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
            onClick={close}
            type="button"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-6 pb-8">
          <DraftDetails
            equipmentId={equipmentId}
            firmId={firmId}
            projectId={projectId}
            row={row}
          />
          <EquipmentSpecifications
            equipmentId={equipmentId}
            firmId={firmId}
            projectId={projectId}
          />
          <EquipmentLineage
            equipmentId={equipmentId}
            firmId={firmId}
            projectId={projectId}
          />
        </div>
      </div>
    </dialog>
  );
}

const fields = [
  { name: "equipmentTag", label: "Tag", placeholder: "CRAH-A-01", max: 64 },
  {
    name: "equipmentType",
    label: "Type",
    placeholder: "CRAH, pump, AHU…",
    max: 80,
  },
  {
    name: "discipline",
    label: "Discipline",
    placeholder: "Mechanical",
    max: 80,
  },
  {
    name: "buildingArea",
    label: "Building / area",
    placeholder: "Building 1",
    max: 120,
  },
  { name: "room", label: "Room", placeholder: "Data Hall A", max: 120 },
  { name: "system", label: "System", placeholder: "CRAH cooling", max: 120 },
  {
    name: "description",
    label: "Description",
    placeholder: "Short description",
    max: 200,
    wide: true,
  },
  {
    name: "location",
    label: "Location notes",
    placeholder: "Row 3, north wall",
    max: 160,
    wide: true,
  },
] as const;

/**
 * Direct edits for an item nobody has approved or sent for review yet. After
 * that, the item's details change only through change review.
 */
function DraftDetails({
  firmId,
  projectId,
  equipmentId,
  row,
}: {
  firmId: Id<"firms">;
  projectId: Id<"projects">;
  equipmentId: Id<"projectEquipment">;
  row?: Row;
}) {
  const state = useQuery(api.projectRegister.editState, {
    firmId,
    projectId,
    equipmentId,
  });
  const editDraft = useMutation(api.projectRegister.editDraft);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // "saved" holds the Save button as a confirmation before the form folds
  // back; "done" keeps a quiet note on the strip afterwards.
  const [saved, setSaved] = useState<"saved" | "done" | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const heightBefore = useRef(0);
  useLayoutEffect(() => {
    if (boxRef.current) morphHeight(boxRef.current, heightBefore.current);
    heightBefore.current = 0;
  }, [editing]);
  useEffect(() => {
    if (saved !== "saved") return;
    const timer = window.setTimeout(() => {
      heightBefore.current = boxRef.current?.offsetHeight ?? 0;
      setEditing(false);
      setSaved("done");
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [saved]);
  const toggleEditing = (next: boolean) => {
    heightBefore.current = boxRef.current?.offsetHeight ?? 0;
    setSaved(null);
    setEditing(next);
  };

  if (!state || !row) return null;
  if (!state.editable)
    return (
      <p className="mt-4 rounded-lg bg-secondary/60 px-3 py-2 text-[13px] text-muted-foreground">
        {state.reason === "in_review"
          ? "A change to this item is in review, so its details change through the Changes tab."
          : "This item has approved values, so its details change through a proposal on the Changes tab."}
      </p>
    );
  if (!state.canEdit) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saved === "saved") return;
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    setSaving(true);
    setError(null);
    try {
      await editDraft({
        firmId,
        projectId,
        equipmentId,
        equipmentTag: value("equipmentTag"),
        discipline: value("discipline"),
        equipmentType: value("equipmentType"),
        description: value("description"),
        buildingArea: value("buildingArea"),
        room: value("room"),
        system: value("system"),
        location: value("location"),
      });
      setSaved("saved");
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : "";
      setError(
        reason.includes("REVIEW_REQUIRED")
          ? "Someone started a review on this item, so its details now change through the Changes tab."
          : reason.includes("EQUIPMENT_DETAILS_REQUIRED")
            ? "Keep a type or description."
            : "We couldn’t save these details. Check them and try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!editing)
    return (
      <div
        className="mt-4 flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-lg border border-dashed border-border px-3 py-2"
        ref={boxRef}
      >
        <p
          className={`text-[13px] ${saved === "done" ? "confirm-in text-primary" : "text-muted-foreground"}`}
          role={saved === "done" ? "status" : undefined}
        >
          {saved === "done"
            ? "Details saved. Nothing is approved yet, so you can still edit them directly."
            : "Draft item: nothing approved yet, so you can edit its details directly."}
        </p>
        <Button
          className="h-9 px-3"
          onClick={() => toggleEditing(true)}
          type="button"
          variant="outline"
        >
          <Pencil aria-hidden="true" />
          Edit details
        </Button>
      </div>
    );

  return (
    <div className="mt-4 overflow-hidden" ref={boxRef}>
      <form
        className="reveal-wipe grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-2"
        onSubmit={handleSubmit}
      >
        {fields.map((field) => (
          <label
            className={`text-sm font-medium ${"wide" in field && field.wide ? "sm:col-span-2" : ""}`}
            key={field.name}
          >
            {field.label}
            <input
              className={inputClass}
              defaultValue={row[field.name] ?? ""}
              maxLength={field.max}
              name={field.name}
              placeholder={field.placeholder}
            />
          </label>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
          <p aria-live="polite" className="text-[13px]">
            {error ? (
              <span className="text-destructive" role="alert">
                {error}
              </span>
            ) : null}
          </p>
          <div className="flex gap-2">
            <Button
              className="h-9 px-3"
              onClick={() => toggleEditing(false)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              className="h-9 px-3"
              disabled={saving}
              pending={saving}
              type="submit"
            >
              <Swap swapKey={saved === "saved" ? "saved" : "idle"}>
                {saved === "saved" ? (
                  <>
                    <Check aria-hidden="true" />
                    Saved
                  </>
                ) : (
                  "Save details"
                )}
              </Swap>
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

/** Adds one register item. Values are added afterwards from its panel. */
export function AddEquipmentDialog({
  firmId,
  projectId,
  open,
  onClose,
}: {
  firmId: Id<"firms">;
  projectId: Id<"projects">;
  open: boolean;
  onClose: () => void;
}) {
  const create = useMutation(api.projectRegister.create);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    setSaving(true);
    setError(null);
    setSaved(null);
    try {
      await create({
        firmId,
        projectId,
        equipmentTag: value("equipmentTag"),
        discipline: value("discipline"),
        equipmentType: value("equipmentType"),
        description: value("description"),
        buildingArea: value("buildingArea"),
        room: value("room"),
        system: value("system"),
        location: value("location"),
      });
      setSaved(value("equipmentTag") || value("equipmentType") || "Item");
      form.reset();
      (form.elements.namedItem("equipmentTag") as HTMLInputElement)?.focus();
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : "";
      setError(
        reason.includes("EQUIPMENT_DETAILS_REQUIRED")
          ? "Add a type or description before saving."
          : reason.includes("LIMIT")
            ? "This project has reached its equipment limit."
            : "We couldn’t save this item. Check the details and try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      description="Gaps are fine. Missing room or system stays flagged until someone fills it in."
      onClose={() => {
        setSaved(null);
        setError(null);
        onClose();
      }}
      open={open}
      title="Add equipment"
      wide
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
        {fields.map((field) => (
          <label
            className={`text-sm font-medium ${"wide" in field && field.wide ? "sm:col-span-2" : ""}`}
            key={field.name}
          >
            {field.label}
            <input
              className={inputClass}
              maxLength={field.max}
              name={field.name}
              placeholder={field.placeholder}
            />
          </label>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
          <p aria-live="polite" className="text-[13px]">
            {error ? (
              <span className="text-destructive" role="alert">
                {error}
              </span>
            ) : saved ? (
              <span className="text-emerald-600 dark:text-emerald-400">
                {saved} added. Add another or close.
              </span>
            ) : null}
          </p>
          <div className="flex gap-2">
            <Button
              className="h-10 px-4"
              onClick={onClose}
              type="button"
              variant="outline"
            >
              Done
            </Button>
            <Button
              className="h-10 px-4"
              disabled={saving}
              pending={saving}
              type="submit"
            >
              {saving ? "Saving…" : "Add item"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
