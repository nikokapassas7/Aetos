"use client";

import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { UserButton } from "@clerk/nextjs";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";

import { EquipmentSpecifications } from "./equipment-specifications";

export function ProjectRegister() {
  return (
    <>
      <AuthLoading>
        <main className="min-h-screen px-5 py-10">
          <p role="status">Connecting your account…</p>
        </main>
      </AuthLoading>
      <Unauthenticated>
        <main className="min-h-screen px-5 py-10">
          <h1 className="text-2xl font-semibold">Sign in to continue</h1>
          <Link
            className="mt-4 inline-block text-primary underline"
            href="/sign-in"
          >
            Sign in
          </Link>
        </main>
      </Unauthenticated>
      <Authenticated>
        <RegisterContent />
      </Authenticated>
    </>
  );
}

function RegisterContent() {
  const { projectId: rawProjectId } = useParams<{ projectId: string }>();
  const projectId = rawProjectId as Id<"projects">;
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const projects = useQuery(
    api.preparation.listProjects,
    workspace ? { firmId: workspace.firmId } : "skip",
  );
  const project = projects?.find((item) => item._id === projectId);
  const equipment = useQuery(
    api.projectRegister.list,
    workspace && project ? { firmId: workspace.firmId, projectId } : "skip",
  );
  const createEquipment = useMutation(api.projectRegister.create);
  const [openEquipment, setOpenEquipment] =
    useState<Id<"projectEquipment"> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const value = (name: string) => String(values.get(name) ?? "");
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await createEquipment({
        firmId: workspace.firmId,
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
      form.reset();
      setSaved(true);
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : "";
      setError(
        reason.includes("EQUIPMENT_DETAILS_REQUIRED")
          ? "Add an equipment type or description before saving."
          : "We couldn’t save this equipment record. Check the details and try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between border-b border-border pb-5">
          <div>
            <Link
              className="text-sm font-semibold text-primary"
              href="/projects"
            >
              Aetos Flow · Projects
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">
              Project equipment register
            </p>
          </div>
          <UserButton />
        </header>

        {!workspace || projects === undefined ? (
          <p className="mt-8 text-sm text-muted-foreground" role="status">
            Loading your project…
          </p>
        ) : !project ? (
          <section className="mt-10 rounded-xl border border-border bg-card p-6">
            <h1 className="text-2xl font-semibold">Project not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              This project may have been removed or you may not have access.
            </p>
            <Link
              className="mt-4 inline-block text-sm text-primary underline"
              href="/projects"
            >
              Back to projects
            </Link>
          </section>
        ) : (
          <>
            <section className="mt-10">
              <p className="text-sm font-medium text-muted-foreground">
                {project.siteName}
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight">
                {project.name}
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
                A project-owned working list of equipment by room and system.
                Records can start incomplete; missing information stays visible
                until someone fills it in.
              </p>
            </section>

            <form
              className="mt-8 grid gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-2"
              onSubmit={handleSubmit}
            >
              <div className="sm:col-span-2">
                <h2 className="text-lg font-semibold">Add equipment</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Type or description is required. Equipment tag is optional.
                </p>
              </div>
              <Field label="Equipment tag" name="equipmentTag" maxLength={64} />
              <Field
                label="Discipline"
                name="discipline"
                maxLength={80}
                placeholder="Mechanical, electrical…"
              />
              <Field
                label="Equipment type"
                name="equipmentType"
                maxLength={120}
                placeholder="CRAC, pump, panel…"
              />
              <Field
                label="Description"
                name="description"
                maxLength={500}
                placeholder="Capacity, model, or short description"
              />
              <Field
                label="Building / area"
                name="buildingArea"
                maxLength={120}
              />
              <Field label="Room" name="room" maxLength={120} />
              <Field
                label="System"
                name="system"
                maxLength={120}
                placeholder="Cooling, domestic water…"
              />
              <Field label="Location notes" name="location" maxLength={160} />
              {error ? (
                <p
                  className="text-sm text-destructive sm:col-span-2"
                  role="alert"
                >
                  {error}
                </p>
              ) : null}
              {saved ? (
                <p className="text-sm text-primary sm:col-span-2" role="status">
                  Equipment record saved.
                </p>
              ) : null}
              <div className="sm:col-span-2">
                <Button disabled={saving} type="submit">
                  {saving ? "Saving…" : "Save equipment"}
                </Button>
              </div>
            </form>

            <section className="mt-10">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-xl font-semibold">Equipment</h2>
                {equipment ? (
                  <p className="text-sm text-muted-foreground">
                    {equipment.length}{" "}
                    {equipment.length === 1 ? "record" : "records"}
                    {equipment.length === 500 ? " · showing the first 500" : ""}
                  </p>
                ) : null}
              </div>
              {equipment === undefined ? (
                <p className="mt-4 text-sm text-muted-foreground" role="status">
                  Loading equipment…
                </p>
              ) : equipment.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
                  No equipment has been added to this project yet.
                </p>
              ) : (
                <div className="mt-4 grid gap-3">
                  {equipment.map((item) => (
                    <article
                      className="rounded-xl border border-border bg-card p-5"
                      key={item._id}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="font-semibold">
                            {item.equipmentTag ||
                              item.equipmentType ||
                              item.description}
                          </h3>
                          {item.equipmentTag && item.equipmentType ? (
                            <p className="mt-1 text-sm text-muted-foreground">
                              {item.equipmentType}
                            </p>
                          ) : null}
                          {item.description ? (
                            <p className="mt-2 text-sm">{item.description}</p>
                          ) : null}
                        </div>
                        <span className="rounded-full border border-border px-2.5 py-1 text-xs">
                          {item.incomplete ? "Incomplete" : "Draft"}
                        </span>
                      </div>
                      <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                        <DataPoint label="Discipline" value={item.discipline} />
                        <DataPoint
                          label="Building / area"
                          value={item.buildingArea}
                        />
                        <DataPoint label="System" value={item.system} />
                        <DataPoint label="Room" value={item.room} />
                        <DataPoint label="Location" value={item.location} />
                      </dl>
                      {item.incomplete ? (
                        <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                          Missing: {item.missingFields.join(", ")}
                        </p>
                      ) : null}
                      <Button
                        className="mt-4"
                        type="button"
                        aria-expanded={openEquipment === item._id}
                        onClick={() =>
                          setOpenEquipment(
                            openEquipment === item._id ? null : item._id,
                          )
                        }
                      >
                        {openEquipment === item._id
                          ? "Close specifications"
                          : "Open specifications & history"}
                      </Button>
                      {openEquipment === item._id ? (
                        <EquipmentSpecifications
                          firmId={workspace.firmId}
                          projectId={projectId}
                          equipmentId={item._id}
                        />
                      ) : null}
                    </article>
                  ))}
                </div>
              )}
              <p className="mt-5 text-xs text-muted-foreground">
                Equipment records can remain incomplete. Open a record’s
                specifications to inspect source-linked values, proposals, and
                approval history.
              </p>
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function Field({
  label,
  name,
  maxLength,
  placeholder,
}: {
  label: string;
  name: string;
  maxLength: number;
  placeholder?: string;
}) {
  return (
    <label className="space-y-2 text-sm font-medium">
      {label}
      <input
        className="h-10 w-full rounded-lg border border-input bg-background px-3 font-normal"
        maxLength={maxLength}
        name={name}
        placeholder={placeholder}
      />
    </label>
  );
}

function DataPoint({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{value || "Not set"}</dd>
    </div>
  );
}
