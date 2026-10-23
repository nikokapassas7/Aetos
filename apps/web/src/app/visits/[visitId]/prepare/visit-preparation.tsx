"use client";

import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import { useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useUser, UserButton } from "@clerk/nextjs";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";

export function VisitPreparation({ visitId }: { visitId: string }) {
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
        <PreparationContent visitId={visitId as Id<"siteVisits">} />
      </Authenticated>
    </>
  );
}

function PreparationContent({ visitId }: { visitId: Id<"siteVisits"> }) {
  const { user } = useUser();
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const visit = useQuery(
    api.preparation.getVisit,
    workspace ? { firmId: workspace.firmId, visitId } : "skip",
  );
  const importCsv = useMutation(api.preparation.importEquipmentCsv);
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState("");
  const [tagColumn, setTagColumn] = useState("");
  const [descriptionColumn, setDescriptionColumn] = useState("");
  const [locationColumn, setLocationColumn] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const preview = useQuery(
    api.preparation.previewEquipmentCsv,
    workspace && csv
      ? {
          firmId: workspace.firmId,
          visitId,
          csv,
          ...(tagColumn ? { tagColumn } : {}),
          ...(descriptionColumn ? { descriptionColumn } : {}),
          ...(locationColumn ? { locationColumn } : {}),
        }
      : "skip",
  );

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setMessage(null);
    if (!file) return;
    if (file.size > 1_000_000) {
      setCsv("");
      setMessage("Choose a CSV smaller than 1 MB.");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setCsv("");
      setMessage("Choose a .csv spreadsheet file.");
      return;
    }
    try {
      const text = await file.text();
      setCsv(text);
      setFileName(file.name);
      setTagColumn("");
      setDescriptionColumn("");
      setLocationColumn("");
    } catch {
      setCsv("");
      setMessage(
        "We couldn’t read that file. Try saving it as CSV and choose it again.",
      );
    }
  }

  async function confirmImport() {
    if (!workspace || !preview?.valid) return;
    setSaving(true);
    setMessage(null);
    try {
      const result = await importCsv({
        firmId: workspace.firmId,
        visitId,
        csv,
        ...(tagColumn ? { tagColumn } : {}),
        ...(descriptionColumn ? { descriptionColumn } : {}),
        ...(locationColumn ? { locationColumn } : {}),
      });
      setMessage(
        `${result.importedCount} equipment items added to this visit.`,
      );
      setCsv("");
      setFileName("");
      setTagColumn("");
      setDescriptionColumn("");
      setLocationColumn("");
    } catch {
      setMessage(
        "The list wasn’t imported. Correct the highlighted problems or try again; your saved list is unchanged.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between border-b border-border pb-5">
          <div>
            <Link className="text-sm font-semibold text-primary" href="/">
              Aetos Flow
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">
              Visit preparation
            </p>
          </div>
          <UserButton />
        </header>
        <p className="mt-8">
          <Link className="text-sm text-primary underline" href="/projects">
            ← Projects and visits
          </Link>
        </p>
        {visit === undefined ? (
          <p className="mt-8 text-sm text-muted-foreground" role="status">
            Loading visit…
          </p>
        ) : visit === null ? (
          <section className="mt-8 rounded-xl border border-border bg-card p-6">
            <h1 className="text-2xl font-semibold">Visit not available</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              This visit may belong to another engineer or firm.
            </p>
          </section>
        ) : (
          <>
            <section className="mt-8">
              <p className="text-sm text-muted-foreground">
                {visit.project?.name} · {visit.project?.siteName}
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight">
                {visit.title}
              </h1>
              <p className="mt-3 text-sm text-muted-foreground">
                Lead engineer:{" "}
                {visit.leadSubject === user?.id ? "you" : "assigned engineer"}
              </p>
              <p className="mt-4 inline-flex rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground">
                {visit.equipmentListState === "imported"
                  ? `${visit.equipment.length} equipment items`
                  : "Equipment list needed"}
              </p>
              <p className="mt-4">
                <Link
                  className="text-sm font-medium text-primary underline"
                  href={`/visits/${visitId}/review`}
                >
                  Upload and review evidence
                </Link>
              </p>
            </section>
            {visit.equipmentListState === "imported" ? (
              <section
                aria-labelledby="saved-equipment-heading"
                className="mt-8 rounded-xl border border-border bg-card p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2
                    className="text-xl font-semibold"
                    id="saved-equipment-heading"
                  >
                    Saved equipment list
                  </h2>
                  <p className="text-sm text-muted-foreground" role="status">
                    {visit.equipment.length} equipment items saved to this visit
                  </p>
                </div>
                {visit.equipment.length ? (
                  <div className="mt-4 overflow-x-auto rounded-lg border border-border">
                    <table className="w-full min-w-max text-left text-sm">
                      <thead className="bg-muted">
                        <tr>
                          <th className="p-3">Source row</th>
                          {visit.equipment[0]?.sourceHeaders.map(
                            (header, index) => (
                              <th className="p-3" key={`${index}-${header}`}>
                                {header}
                              </th>
                            ),
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {visit.equipment.map((item) => (
                          <tr className="border-t border-border" key={item._id}>
                            <td className="p-3 tabular-nums">
                              {item.sourceRowNumber}
                            </td>
                            {item.sourceValues.map((value, index) => (
                              <td
                                className="max-w-64 p-3 whitespace-pre-wrap"
                                key={`${item._id}-${index}`}
                              >
                                {value || "—"}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-muted-foreground">
                    No equipment rows are currently saved for this visit.
                  </p>
                )}
              </section>
            ) : null}
            <section className="mt-8 rounded-xl border border-border bg-card p-5 sm:p-6">
              <h2 className="text-xl font-semibold">
                Add the existing equipment list
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                Choose a CSV file, then map the columns that identify equipment.
                Every original column is kept with its row so source details
                aren’t lost. An invalid list won’t replace a previously saved
                one.
              </p>
              <label className="mt-5 block space-y-2 text-sm font-medium">
                CSV spreadsheet
                <input
                  accept=".csv,text/csv"
                  className="block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-primary file:px-4 file:py-2 file:text-primary-foreground"
                  onChange={selectFile}
                  type="file"
                />
              </label>
              {fileName ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  Selected: {fileName}
                </p>
              ) : null}
              {preview?.headers.length ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  {(
                    [
                      ["Equipment tag", tagColumn, setTagColumn],
                      ["Description", descriptionColumn, setDescriptionColumn],
                      ["Location", locationColumn, setLocationColumn],
                    ] as const
                  ).map(([label, value, setter]) => (
                    <label
                      className="space-y-2 text-sm font-medium"
                      key={label}
                    >
                      {label}
                      <select
                        className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal"
                        onChange={(event) => setter(event.target.value)}
                        value={value}
                      >
                        <option value="">Not provided</option>
                        {preview.headers.map((header) => (
                          <option key={header} value={header}>
                            {header}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              ) : null}
              {preview ? (
                <div className="mt-5" aria-live="polite">
                  <p className="text-sm font-medium">
                    {preview.rowCount} row{preview.rowCount === 1 ? "" : "s"}{" "}
                    found · {preview.existingCount} currently saved
                  </p>
                  {preview.errors.length ? (
                    <ul
                      className="mt-3 list-disc space-y-1 pl-5 text-sm text-destructive"
                      role="alert"
                    >
                      {preview.errors.map((error, index) => (
                        <li key={`${index}-${error}`}>{error}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-green-700">
                      The list is ready to import.
                    </p>
                  )}
                  {preview.rows.length ? (
                    <div className="mt-4 overflow-x-auto rounded-lg border border-border">
                      <table className="w-full min-w-96 text-left text-sm">
                        <thead className="bg-muted">
                          <tr>
                            <th className="p-3">Row</th>
                            <th className="p-3">Equipment tag</th>
                            <th className="p-3">Description</th>
                            <th className="p-3">Location</th>
                          </tr>
                        </thead>
                        <tbody>
                          {preview.rows.slice(0, 8).map((row) => (
                            <tr
                              className="border-t border-border"
                              key={row.sourceRowNumber}
                            >
                              <td className="p-3">{row.sourceRowNumber}</td>
                              <td className="p-3">{row.tag || "—"}</td>
                              <td className="p-3">{row.description || "—"}</td>
                              <td className="p-3">{row.location || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {preview.rowCount > 8 ? (
                        <p className="p-3 text-xs text-muted-foreground">
                          Showing the first 8 rows. All {preview.rowCount} rows
                          will be checked.
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : csv ? (
                <p className="mt-4 text-sm text-muted-foreground" role="status">
                  Checking spreadsheet…
                </p>
              ) : null}
              {message ? (
                <p className="mt-4 text-sm" role="status">
                  {message}
                </p>
              ) : null}
              <div className="mt-5">
                <Button
                  disabled={saving || !preview?.valid}
                  onClick={() => void confirmImport()}
                  type="button"
                >
                  {saving ? "Importing…" : "Import equipment list"}
                </Button>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
