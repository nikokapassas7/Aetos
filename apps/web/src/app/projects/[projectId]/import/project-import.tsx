"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useState, type ChangeEvent } from "react";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import {
  NoWorkspace,
  PageHeading,
  SignedInOnly,
  WorkspaceShell,
} from "@/components/workspace-shell";
import { ProjectTabs } from "../project-tabs";

type Scope = { firmId: Id<"firms">; projectId: Id<"projects"> };
type Preview = FunctionReturnType<typeof api.projectImport.preview>;
type PreviewRow = Preview["rows"][number];
type Candidate = PreviewRow["candidates"][number];
type Choice = "create" | "skip" | "leave" | `link:${string}`;
type Resolution = {
  rowNumber: number;
  action: "create" | "skip" | "leave" | "link";
  equipmentId?: Id<"projectEquipment">;
};

const MAX_FILE_BYTES = 1_000_000;

// Field order and header guesses for column mapping. A guess only fills an
// empty choice; the engineer can change every mapping before preview.
const FIELDS = [
  {
    field: "equipmentTag",
    label: "Equipment tag",
    guess: /\btag\b|\bmark\b/i,
  },
  {
    field: "equipmentType",
    label: "Equipment type",
    guess: /\btype\b/i,
  },
  { field: "description", label: "Description", guess: /desc/i },
  { field: "discipline", label: "Discipline", guess: /discipline|trade/i },
  {
    field: "buildingArea",
    label: "Building / area",
    guess: /building|area|level|floor/i,
  },
  { field: "room", label: "Room", guess: /\broom\b|\bspace\b/i },
  { field: "system", label: "System", guess: /system/i },
  { field: "location", label: "Location notes", guess: /location/i },
  {
    field: "sourceKey",
    label: "Source ID (stable row identifier)",
    guess: /asset id|source id|unique id|^id$/i,
  },
] as const;

const selectClass =
  "mt-1 h-9 w-full rounded-lg border border-input bg-background px-2 text-sm font-normal";

function newKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function headersOf(csv: string) {
  const firstLine = csv.split(/\r?\n/, 1)[0] ?? "";
  return firstLine
    .split(",")
    .map((header) => header.replace(/^"|"$/g, "").trim())
    .filter(Boolean);
}

function guessMapping(headers: string[]) {
  const used = new Set<string>();
  const mapping: Record<string, string> = {};
  for (const { field, guess } of FIELDS) {
    const column = headers.find(
      (header) => !used.has(header) && guess.test(header),
    );
    if (column) {
      mapping[field] = column;
      used.add(column);
    }
  }
  return mapping;
}

function candidateText(candidate: Candidate) {
  const where = [candidate.buildingArea, candidate.room, candidate.location]
    .filter(Boolean)
    .join(" · ");
  return `${candidate.label}${candidate.equipmentType ? ` (${candidate.equipmentType})` : ""}${where ? ` — ${where}` : ""}`;
}

function errorMessage(cause: unknown) {
  const value = cause instanceof Error ? cause.message : "";
  if (value.includes("IMPORT_VALIDATION_FAILED"))
    return "The file or column mapping has errors. Fix them in the preview before importing.";
  if (value.includes("INVALID_RESOLUTION"))
    return "A chosen match is no longer valid. Refresh the preview and choose again.";
  if (value.includes("ROW_ALREADY_RESOLVED"))
    return "Someone already resolved this row.";
  if (value.includes("VISIT_EQUIPMENT_ALREADY_LINKED"))
    return "This visit row is already linked to a different project record.";
  if (value.includes("FORBIDDEN"))
    return "Your account cannot import into this project.";
  return "The import didn’t finish. Nothing was saved, so you can safely try again.";
}

const kindLabels: Record<PreviewRow["kind"], string> = {
  new: "New record",
  match: "Matched by source ID",
  already_imported: "Already imported",
  ambiguous: "Needs a decision",
  invalid: "Can’t import",
};

const outcomeLabels = {
  created: "Created",
  linked: "Linked",
  already_imported: "Already imported",
  skipped: "Skipped",
  unresolved: "Unresolved",
  failed: "Failed",
} as const;

function Badge({
  tone,
  children,
}: {
  tone?: "warn" | "bad";
  children: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] leading-4 font-medium whitespace-nowrap ${
        tone === "bad"
          ? "border-destructive/40 text-destructive"
          : tone === "warn"
            ? "border-amber-500/50 text-amber-700 dark:text-amber-400"
            : "border-border text-muted-foreground"
      }`}
    >
      {children}
    </span>
  );
}

export function ProjectImport() {
  return (
    <SignedInOnly>
      <ImportContent />
    </SignedInOnly>
  );
}

function ImportContent() {
  const { projectId: rawProjectId } = useParams<{ projectId: string }>();
  const projectId = rawProjectId as Id<"projects">;
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const projects = useQuery(
    api.preparation.listProjects,
    workspace ? { firmId: workspace.firmId } : "skip",
  );
  const project = projects?.find((item) => item._id === projectId);
  const [selectedImport, setSelectedImport] =
    useState<Id<"projectImports"> | null>(null);

  if (workspace === null) return <NoWorkspace />;

  return (
    <WorkspaceShell
      active="projects"
      crumbs={[
        { label: "Projects", href: "/projects" },
        { label: project?.name ?? "Project", href: `/projects/${projectId}` },
        { label: "Import schedule" },
      ]}
    >
      <div className="max-w-6xl">
        {!workspace || projects === undefined ? (
          <p className="text-sm text-muted-foreground" role="status">
            Loading your project…
          </p>
        ) : !project ? (
          <section className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-1)]">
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
            <PageHeading
              actions={
                <Link
                  className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"
                  href={`/projects/${projectId}/register`}
                >
                  Back to register
                </Link>
              }
              description="Preview an equipment schedule, map its columns, and decide what happens to each row before anything is saved. Every original row and column is kept for audit. Rows that share a tag with an existing record are never merged without your choice."
              eyebrow={project.name}
              title="Import equipment schedule"
            />
            <ProjectTabs projectId={projectId} />
            <ImportWizard
              scope={{ firmId: workspace.firmId, projectId }}
              onImported={setSelectedImport}
            />
            <ImportHistory
              scope={{ firmId: workspace.firmId, projectId }}
              selected={selectedImport}
              onSelect={setSelectedImport}
            />
            <VisitBridge scope={{ firmId: workspace.firmId, projectId }} />
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}

function ImportWizard({
  scope,
  onImported,
}: {
  scope: Scope;
  onImported: (importId: Id<"projectImports">) => void;
}) {
  const [file, setFile] = useState<{
    name: string;
    size: number;
    csv: string;
  } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [choices, setChoices] = useState<Record<number, Choice>>({});
  const [idempotencyKey, setIdempotencyKey] = useState(newKey);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const commit = useMutation(api.projectImport.commit);
  const mappingList = FIELDS.map(({ field }) => ({
    field,
    column: mapping[field] ?? "",
  })).filter((item) => item.column);
  const preview = useQuery(
    api.projectImport.preview,
    file ? { ...scope, csv: file.csv, mapping: mappingList } : "skip",
  );
  const headers = preview?.headers.length
    ? preview.headers
    : file
      ? headersOf(file.csv)
      : [];

  function resetDecisions() {
    setChoices({});
    setIdempotencyKey(newKey());
    setResult(null);
    setError(null);
  }

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    setFileError(null);
    resetDecisions();
    if (!chosen) return setFile(null);
    if (chosen.size > MAX_FILE_BYTES) {
      setFile(null);
      return setFileError("Choose a CSV file smaller than 1 MB.");
    }
    const csv = await chosen.text();
    setFile({ name: chosen.name, size: chosen.size, csv });
    setMapping(guessMapping(headersOf(csv)));
  }

  function choiceFor(row: PreviewRow): Choice {
    return choices[row.rowNumber] ?? (row.kind === "new" ? "create" : "leave");
  }

  async function runImport() {
    if (!file || !preview?.valid) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const resolutions = preview.rows.flatMap((row): Resolution[] => {
        if (row.kind !== "new" && row.kind !== "ambiguous") return [];
        const choice = choiceFor(row);
        if (choice.startsWith("link:"))
          return [
            {
              rowNumber: row.rowNumber,
              action: "link" as const,
              equipmentId: choice.slice(5) as Id<"projectEquipment">,
            },
          ];
        return [
          {
            rowNumber: row.rowNumber,
            action: choice as "create" | "skip" | "leave",
          },
        ];
      });
      const outcome = await commit({
        ...scope,
        csv: file.csv,
        fileName: file.name,
        fileSize: file.size,
        mapping: mappingList,
        resolutions,
        idempotencyKey,
      });
      const { counts } = outcome;
      setResult(
        `${outcome.replayed ? "This import was already saved. " : ""}${counts.created} created, ${counts.linked} linked, ${counts.alreadyImported} already imported, ${counts.skipped} skipped, ${counts.unresolved} left unresolved, ${counts.failed} failed.`,
      );
      onImported(outcome.importId);
      setFile(null);
      setChoices({});
      setIdempotencyKey(newKey());
    } catch (cause) {
      // Keep the same idempotency key so a retry cannot save the import twice.
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const willSave = preview
    ? preview.rows.filter((row) => {
        if (row.kind === "invalid" || row.kind === "already_imported")
          return false;
        const choice = choiceFor(row);
        return (
          row.kind === "match" || (choice !== "skip" && choice !== "leave")
        );
      }).length
    : 0;

  return (
    <section className="mt-8 space-y-5 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)] sm:p-6">
      <div>
        <h2 className="text-lg font-semibold">1. Choose a CSV schedule</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          CSV only, up to 1 MB and 500 rows. Use synthetic or approved project
          data.
        </p>
        <input
          accept=".csv,text/csv"
          aria-label="Equipment schedule CSV"
          className="mt-3 block text-sm"
          key={file ? "chosen" : "empty"}
          onChange={chooseFile}
          type="file"
        />
        {fileError ? (
          <p className="mt-2 text-sm text-destructive" role="alert">
            {fileError}
          </p>
        ) : null}
        {result ? (
          <p className="mt-3 text-sm text-primary" role="status">
            Import saved: {result}
          </p>
        ) : null}
      </div>

      {file ? (
        <>
          <div>
            <h2 className="text-lg font-semibold">2. Map columns</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {file.name} · {(file.size / 1024).toFixed(1)} KB. Map an equipment
              type or description at minimum. Unmapped columns are still kept
              with each row.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {FIELDS.map(({ field, label }) => (
                <label className="text-sm font-medium" key={field}>
                  {label}
                  <select
                    className={selectClass}
                    onChange={(event) => {
                      setMapping({ ...mapping, [field]: event.target.value });
                      resetDecisions();
                    }}
                    value={mapping[field] ?? ""}
                  >
                    <option value="">Not mapped</option>
                    {headers.map((header) => (
                      <option key={header} value={header}>
                        {header}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-lg font-semibold">3. Review rows</h2>
            {preview === undefined ? (
              <p className="mt-2 text-sm text-muted-foreground" role="status">
                Checking rows against the register…
              </p>
            ) : !preview.valid ? (
              <ul
                className="mt-2 list-disc space-y-1 pl-5 text-sm text-destructive"
                role="alert"
              >
                {preview.fileErrors.slice(0, 20).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : (
              <>
                <p className="mt-1 text-sm text-muted-foreground">
                  {preview.rows.length} rows: {preview.counts.new} new,{" "}
                  {preview.counts.ambiguous} need a decision,{" "}
                  {preview.counts.match} matched by source ID,{" "}
                  {preview.counts.already_imported} already imported,{" "}
                  {preview.counts.invalid} can’t be imported.
                  {preview.unmappedColumns.length
                    ? ` Kept as raw values only: ${preview.unmappedColumns.join(", ")}.`
                    : ""}
                </p>
                <div className="mt-3 overflow-x-auto rounded-xl border border-border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted/50 text-xs text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Tag / type</th>
                        <th className="px-3 py-2">Room / system</th>
                        <th className="px-3 py-2">What happens</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.rows.map((row) => (
                        <PreviewRowView
                          choice={choiceFor(row)}
                          key={row.rowNumber}
                          onChoose={(choice) =>
                            setChoices({ ...choices, [row.rowNumber]: choice })
                          }
                          row={row}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={busy || !preview?.valid}
              onClick={runImport}
              type="button"
            >
              {busy
                ? "Importing…"
                : error
                  ? "Try import again"
                  : `Import ${willSave} ${willSave === 1 ? "row" : "rows"}`}
            </Button>
            <p className="text-xs text-muted-foreground">
              Rows left unresolved or failed are recorded with the import so you
              can deal with them later.
            </p>
          </div>
        </>
      ) : null}
    </section>
  );
}

function PreviewRowView({
  row,
  choice,
  onChoose,
}: {
  row: PreviewRow;
  choice: Choice;
  onChoose: (choice: Choice) => void;
}) {
  const tone =
    row.kind === "invalid"
      ? "bad"
      : row.kind === "ambiguous"
        ? "warn"
        : undefined;
  return (
    <tr className="border-t border-border align-top">
      <td className="px-3 py-2 tabular-nums">{row.rowNumber}</td>
      <td className="px-3 py-2">
        <Badge tone={tone}>{kindLabels[row.kind]}</Badge>
      </td>
      <td className="px-3 py-2">
        <div className="font-medium">{row.fields.equipmentTag || "No tag"}</div>
        <div className="text-xs text-muted-foreground">
          {row.fields.equipmentType || row.fields.description || ""}
        </div>
      </td>
      <td className="px-3 py-2">
        <div>{row.fields.room || row.fields.location || "No room"}</div>
        <div className="text-xs text-muted-foreground">
          {row.fields.system || ""}
        </div>
      </td>
      <td className="px-3 py-2">
        {row.kind === "invalid" ? (
          <p className="text-xs text-destructive">{row.errors.join(" ")}</p>
        ) : row.kind === "already_imported" ? (
          <p className="text-xs text-muted-foreground">
            Same row is already in the register as {row.equipment?.label}. It
            won’t be duplicated.
          </p>
        ) : row.kind === "match" ? (
          <p className="text-xs text-muted-foreground">
            Links to {row.equipment?.label} by source ID.
            {row.differences.length
              ? ` Differences (${row.differences.join(", ")}) are recorded with the row and can be sent to change review after import; they are not applied to the record.`
              : ""}
          </p>
        ) : (
          <select
            aria-label={`Decision for row ${row.rowNumber}`}
            className={selectClass}
            onChange={(event) => onChoose(event.target.value as Choice)}
            value={choice}
          >
            {row.kind === "ambiguous" ? (
              <option value="leave">Decide later (leave unresolved)</option>
            ) : null}
            <option value="create">Create a new record</option>
            {row.candidates.map((candidate) => (
              <option key={candidate._id} value={`link:${candidate._id}`}>
                Same as {candidateText(candidate)}
              </option>
            ))}
            <option value="skip">Skip this row</option>
          </select>
        )}
      </td>
    </tr>
  );
}

function ImportHistory({
  scope,
  selected,
  onSelect,
}: {
  scope: Scope;
  selected: Id<"projectImports"> | null;
  onSelect: (importId: Id<"projectImports"> | null) => void;
}) {
  const imports = useQuery(api.projectImport.listImports, scope);
  return (
    <section className="mt-10">
      <h2 className="text-[15px] font-semibold tracking-[-0.025em]">
        Import history
      </h2>
      {imports === undefined ? (
        <p className="mt-3 text-sm text-muted-foreground" role="status">
          Loading imports…
        </p>
      ) : imports.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
          No schedules have been imported into this project yet.
        </p>
      ) : (
        <ul className="mt-3 grid gap-2">
          {imports.map((item) => (
            <li
              className="rounded-xl border border-border bg-card p-4 shadow-[var(--shadow-1)]"
              key={item._id}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{item.fileName}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(item.importedAt).toLocaleString()} ·{" "}
                    {item.counts.created} created · {item.counts.linked} linked
                    · {item.counts.alreadyImported} already imported ·{" "}
                    {item.counts.skipped} skipped · {item.counts.unresolved}{" "}
                    unresolved · {item.counts.failed} failed
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    tone={
                      item.status === "needs_attention" ? "warn" : undefined
                    }
                  >
                    {item.status === "needs_attention"
                      ? "Needs attention"
                      : "Complete"}
                  </Badge>
                  <Button
                    aria-expanded={selected === item._id}
                    onClick={() =>
                      onSelect(selected === item._id ? null : item._id)
                    }
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    {selected === item._id ? "Hide rows" : "Show rows"}
                  </Button>
                </div>
              </div>
              {selected === item._id ? (
                <ImportDetail importId={item._id} scope={scope} />
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ImportDetail({
  scope,
  importId,
}: {
  scope: Scope;
  importId: Id<"projectImports">;
}) {
  const detail = useQuery(api.projectImport.getImport, { ...scope, importId });
  const resolveRow = useMutation(api.projectImport.resolveRow);
  const proposeFromImport = useMutation(api.projectChanges.proposeFromImport);
  const [busyRow, setBusyRow] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [proposed, setProposed] = useState<string | null>(null);
  if (!detail)
    return (
      <p className="mt-3 text-sm text-muted-foreground" role="status">
        Loading rows…
      </p>
    );

  async function resolve(rowId: Id<"projectImportRows">, value: string) {
    setBusyRow(rowId);
    setError(null);
    try {
      await resolveRow({
        ...scope,
        rowId,
        ...(value.startsWith("link:")
          ? {
              action: "link" as const,
              equipmentId: value.slice(5) as Id<"projectEquipment">,
            }
          : { action: value as "create" | "skip" }),
      });
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusyRow(null);
    }
  }

  async function sendDifferences() {
    setBusyRow("differences");
    setError(null);
    setProposed(null);
    try {
      const result = await proposeFromImport({ ...scope, importId });
      setProposed(
        result.created
          ? `${result.created} change${result.created === 1 ? "" : "s"} sent to change review. Records are unchanged until a reviewer approves.`
          : result.existing
            ? "These differences are already in change review."
            : "Linked rows match their records. Nothing to review.",
      );
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusyRow(null);
    }
  }

  const hasFailed = detail.rows.some((row) => row.outcome === "failed");
  const hasLinked = detail.rows.some((row) => row.outcome === "linked");
  return (
    <div className="mt-4">
      {hasLinked ? (
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <Button
            disabled={busyRow === "differences"}
            onClick={() => void sendDifferences()}
            size="sm"
            type="button"
            variant="outline"
          >
            Send differences to change review
          </Button>
          <Link
            className="text-xs text-primary underline"
            href={`/projects/${scope.projectId}/changes`}
          >
            Open change review
          </Link>
          {proposed ? (
            <p className="text-xs text-muted-foreground" role="status">
              {proposed}
            </p>
          ) : null}
        </div>
      ) : null}
      {hasFailed ? (
        <p className="mb-3 text-xs text-muted-foreground">
          To retry failed rows, fix them in the file and import it again. Rows
          that were already imported are recognised and won’t be duplicated.
        </p>
      ) : null}
      {error ? (
        <p className="mb-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Row</th>
              <th className="px-3 py-2">Outcome</th>
              <th className="px-3 py-2">Project record</th>
              {detail.headers.map((header) => (
                <th className="px-3 py-2" key={header}>
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {detail.rows.map((row) => (
              <tr className="border-t border-border align-top" key={row._id}>
                <td className="px-3 py-2 tabular-nums">{row.rowNumber}</td>
                <td className="px-3 py-2">
                  <Badge
                    tone={
                      row.outcome === "failed"
                        ? "bad"
                        : row.outcome === "unresolved"
                          ? "warn"
                          : undefined
                    }
                  >
                    {outcomeLabels[row.outcome]}
                  </Badge>
                  {row.errors.length ? (
                    <p className="mt-1 text-destructive">
                      {row.errors.join(" ")}
                    </p>
                  ) : null}
                </td>
                <td className="min-w-56 px-3 py-2">
                  {row.outcome === "unresolved" ? (
                    <select
                      aria-label={`Resolve row ${row.rowNumber}`}
                      className={selectClass}
                      defaultValue=""
                      disabled={busyRow === row._id}
                      onChange={(event) => {
                        if (event.target.value)
                          void resolve(row._id, event.target.value);
                      }}
                    >
                      <option value="">Choose…</option>
                      <option value="create">Create a new record</option>
                      {row.candidates.map((candidate) => (
                        <option
                          key={candidate._id}
                          value={`link:${candidate._id}`}
                        >
                          Same as {candidateText(candidate)}
                        </option>
                      ))}
                      <option value="skip">Skip this row</option>
                    </select>
                  ) : (
                    (row.equipment?.label ?? "—")
                  )}
                </td>
                {detail.headers.map((header, index) => (
                  <td className="px-3 py-2" key={header}>
                    {row.sourceValues[index] ?? ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function VisitBridge({ scope }: { scope: Scope }) {
  const visits = useQuery(api.projectImport.listVisitEquipment, scope);
  const register = useQuery(api.projectRegister.list, scope);
  const link = useMutation(api.projectImport.linkVisitEquipment);
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!visits || visits.every((visit) => visit.rows.length === 0)) return null;

  async function linkRow(visitEquipmentId: Id<"equipment">) {
    const equipmentId = targets[visitEquipmentId];
    if (!equipmentId) return;
    setBusy(visitEquipmentId);
    setError(null);
    try {
      await link({
        ...scope,
        visitEquipmentId,
        equipmentId: equipmentId as Id<"projectEquipment">,
      });
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="mt-10">
      <h2 className="text-[15px] font-semibold tracking-[-0.025em]">
        Link site visit equipment
      </h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
        Equipment imported into earlier site visits stays as it is. Link a visit
        row to the project record it describes; the visit’s evidence, decisions
        and issued reports are not changed.
      </p>
      {error ? (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {visits.map((visit) =>
        visit.rows.length ? (
          <div className="mt-4" key={visit.visitId}>
            <h3 className="text-sm font-semibold">{visit.title}</h3>
            <ul className="mt-2 grid gap-2">
              {visit.rows.map((row) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 text-sm"
                  key={row.visitEquipmentId}
                >
                  <div>
                    <span className="font-medium">
                      {row.equipmentTag || row.description || "Untitled row"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {" "}
                      · visit row {row.sourceRowNumber}
                      {row.location ? ` · ${row.location}` : ""}
                    </span>
                  </div>
                  {row.linked ? (
                    <Badge>{`Linked to ${row.linked.label}`}</Badge>
                  ) : (
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Project record for visit row ${row.sourceRowNumber}`}
                        className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
                        onChange={(event) =>
                          setTargets({
                            ...targets,
                            [row.visitEquipmentId]: event.target.value,
                          })
                        }
                        value={targets[row.visitEquipmentId] ?? ""}
                      >
                        <option value="">Choose project record…</option>
                        {row.candidates.length ? (
                          <optgroup label="Same tag">
                            {row.candidates.map((candidate) => (
                              <option key={candidate._id} value={candidate._id}>
                                {candidateText(candidate)}
                              </option>
                            ))}
                          </optgroup>
                        ) : null}
                        <optgroup label="All project records">
                          {(register ?? []).map((record) => (
                            <option key={record._id} value={record._id}>
                              {record.equipmentTag ||
                                record.equipmentType ||
                                record.description}
                              {record.room ? ` — ${record.room}` : ""}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                      <Button
                        disabled={
                          !targets[row.visitEquipmentId] ||
                          busy === row.visitEquipmentId
                        }
                        onClick={() => linkRow(row.visitEquipmentId)}
                        size="sm"
                        type="button"
                      >
                        Link
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
    </section>
  );
}
