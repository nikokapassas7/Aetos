"use client";

import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import {
  ExternalLink,
  FileUp,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { ProjectActions } from "../project-page";
import { useKeptValue } from "@/lib/use-kept-value";
import { cn } from "@/lib/utils";
import { AddEquipmentDialog, EquipmentDrawer } from "./equipment-drawer";

// Matches UNASSIGNED in convex/projectLookup.ts.
const UNASSIGNED = "__unassigned__";
const PAGE_SIZE = 50;
const MAX_PAGE = 200;

type Lookup = FunctionReturnType<typeof api.projectLookup.search>;
type Row = Lookup["groups"][number]["rows"][number];
type KeyValue = Row["keyValues"][number];
type StateFilter =
  "all" | "attention" | "proposed" | "needs_source_check" | "gaps" | "current";

const stateOptions: { value: StateFilter; label: string }[] = [
  { value: "all", label: "Any status" },
  { value: "attention", label: "Needs attention" },
  { value: "proposed", label: "Waiting for review" },
  { value: "needs_source_check", label: "Needs source check" },
  { value: "gaps", label: "Missing values or location" },
  { value: "current", label: "Fully current" },
];

const inputClass =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal";

export function EquipmentLookup() {
  return <LookupContent />;
}

function LookupContent() {
  const { projectId: rawProjectId } = useParams<{ projectId: string }>();
  const projectId = rawProjectId as Id<"projects">;
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const compact = searchParams.get("view") === "compact";
  const q = searchParams.get("q") ?? "";
  const filters = {
    discipline: searchParams.get("discipline") ?? "",
    buildingArea: searchParams.get("area") ?? "",
    room: searchParams.get("room") ?? "",
    system: searchParams.get("system") ?? "",
  };
  const rawState = searchParams.get("state") as StateFilter | null;
  const state = stateOptions.some((option) => option.value === rawState)
    ? (rawState as StateFilter)
    : "all";
  const groupBy = searchParams.get("group") === "system" ? "system" : "room";
  const limit = Math.min(
    Math.max(Number(searchParams.get("limit")) || PAGE_SIZE, PAGE_SIZE),
    MAX_PAGE,
  );

  const update = useCallback(
    (changes: Record<string, string | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes))
        if (value) next.set(key, value);
        else next.delete(key);
      if (!("limit" in changes)) next.delete("limit");
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams],
  );

  const [text, setText] = useState(q);
  useEffect(() => {
    if (text.trim() === q) return;
    const timer = setTimeout(
      () => update({ q: text.trim() || undefined }),
      250,
    );
    return () => clearTimeout(timer);
  }, [q, text, update]);

  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const projects = useQuery(
    api.preparation.listProjects,
    workspace ? { firmId: workspace.firmId } : "skip",
  );
  const project = projects?.find((item) => item._id === projectId);
  const live = useQuery(
    api.projectLookup.search,
    workspace && project
      ? {
          firmId: workspace.firmId,
          projectId,
          text: q || undefined,
          discipline: filters.discipline || undefined,
          buildingArea: filters.buildingArea || undefined,
          room: filters.room || undefined,
          system: filters.system || undefined,
          state,
          groupBy,
          limit,
        }
      : "skip",
  );
  // Keep the last results up (dimmed) while a new search loads, so typing
  // or changing a filter never blanks the list.
  const { value: result, stale } = useKeptValue(live);
  const [openRow, setOpenRow] = useState<Id<"projectEquipment"> | null>(
    (searchParams.get("item") as Id<"projectEquipment"> | null) ?? null,
  );
  const [adding, setAdding] = useState(false);
  const openDetails = result?.groups
    .flatMap((group) => group.rows)
    .find((row) => row._id === openRow);

  const hasFilters =
    Boolean(q) || Object.values(filters).some(Boolean) || state !== "all";
  const activeFilterCount = Object.values(filters).filter(Boolean).length;
  const clearAll = () => {
    setText("");
    update({
      q: undefined,
      discipline: undefined,
      area: undefined,
      room: undefined,
      system: undefined,
      state: undefined,
    });
  };
  const compactHref = (() => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("view", "compact");
    return `${pathname}?${next}`;
  })();
  const fullHref = (() => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete("view");
    const query = next.toString();
    return query ? `${pathname}?${query}` : pathname;
  })();

  const loading = !workspace || projects === undefined;
  const notFound = !loading && !project;

  const searchBox = (
    <label className="relative block">
      <span className="sr-only">Search equipment</span>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        autoFocus={compact}
        className={cn(
          inputClass,
          "h-10 pr-10 pl-9 [&::-webkit-search-cancel-button]:appearance-none",
        )}
        maxLength={200}
        onChange={(event) => setText(event.target.value)}
        placeholder="Tag, type, model, room, system or value"
        type="search"
        value={text}
      />
      {text ? (
        <button
          aria-label="Clear search"
          className="absolute top-1/2 right-1 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5 pointer-coarse:after:content-[''] hover:bg-secondary hover:text-foreground"
          onClick={() => {
            setText("");
            update({ q: undefined });
          }}
          type="button"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      ) : null}
    </label>
  );

  const facets = result?.facets;
  const filterControls = (
    <>
      <FacetSelect
        label="Discipline"
        onChange={(value) => update({ discipline: value })}
        options={facets?.disciplines}
        unassigned={facets?.unassigned.discipline}
        unassignedLabel="No discipline"
        value={filters.discipline}
      />
      <FacetSelect
        label="Building / area"
        onChange={(value) => update({ area: value })}
        options={facets?.buildingAreas}
        unassigned={facets?.unassigned.buildingArea}
        unassignedLabel="No building / area"
        value={filters.buildingArea}
      />
      <FacetSelect
        label="Room"
        onChange={(value) => update({ room: value })}
        options={facets?.rooms}
        unassigned={facets?.unassigned.room}
        unassignedLabel="Unassigned location"
        value={filters.room}
      />
      <FacetSelect
        label="System"
        onChange={(value) => update({ system: value })}
        options={facets?.systems}
        unassigned={facets?.unassigned.system}
        unassignedLabel="Unassigned system"
        value={filters.system}
      />
    </>
  );

  // Status has its own chips in the full view; only the compact window, which
  // has no chips, offers it as a dropdown.
  const statusSelect = (
    <label className="block text-xs font-medium text-muted-foreground">
      Status
      <select
        className={cn(inputClass, "mt-1 text-foreground")}
        onChange={(event) =>
          update({
            state:
              event.target.value === "all" ? undefined : event.target.value,
          })
        }
        value={state}
      >
        {stateOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
  const groupToggle = (
    <div
      aria-label="Group equipment"
      className="inline-flex rounded-lg border border-border p-0.5"
      role="group"
    >
      {(["room", "system"] as const).map((value) => (
        <button
          aria-pressed={groupBy === value}
          className={cn(
            "flex h-9 items-center rounded-md px-3 text-[13px] font-medium transition-colors duration-(--duration-hover)",
            groupBy === value
              ? "bg-secondary text-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
          key={value}
          onClick={() =>
            update({ group: value === "room" ? undefined : value })
          }
          type="button"
        >
          {value === "room" ? "By room" : "By system"}
        </button>
      ))}
    </div>
  );

  const body = loading ? (
    <p className="mt-6 text-sm text-muted-foreground" role="status">
      Loading your project…
    </p>
  ) : notFound ? (
    <section className="mt-6 rounded-2xl border border-border bg-card p-6">
      <h1 className="text-xl font-semibold">Project not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This project may have been removed or you may not have access to it.
      </p>
      <Link
        className="mt-4 inline-block text-sm text-primary underline"
        href="/projects"
      >
        Back to projects
      </Link>
    </section>
  ) : (
    <Results
      compact={compact}
      hasFilters={hasFilters}
      onAdd={compact ? undefined : () => setAdding(true)}
      onClear={clearAll}
      onShowMore={() =>
        update({ limit: String(Math.min(limit + PAGE_SIZE, MAX_PAGE)) })
      }
      openRow={openRow}
      projectId={projectId}
      query={q}
      result={result}
      setOpenRow={setOpenRow}
      stale={stale}
    />
  );

  if (compact)
    return (
      <main className="mx-auto min-h-screen max-w-[460px] bg-background text-foreground">
        <header className="sticky top-0 z-10 space-y-3 border-b border-border bg-background/95 px-4 pt-4 pb-3 backdrop-blur">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Equipment lookup</p>
              <h1 className="truncate text-base font-semibold">
                {project?.name ?? "Project"}
              </h1>
              <p className="text-xs text-muted-foreground">
                {[
                  filters.buildingArea && labelFor(filters.buildingArea),
                  filters.room && labelFor(filters.room, "Unassigned location"),
                  filters.system &&
                    labelFor(filters.system, "Unassigned system"),
                ]
                  .filter(Boolean)
                  .join(" · ") || "All rooms and systems"}
              </p>
            </div>
            <Link
              className="shrink-0 text-xs text-primary underline"
              href={fullHref}
            >
              Full view
            </Link>
          </div>
          {searchBox}
          <details>
            <summary className="cursor-pointer text-xs text-muted-foreground">
              Filters{hasFilters ? " (active)" : ""}
            </summary>
            <div className="reveal-wipe-panel mt-2 grid grid-cols-2 gap-2">
              {filterControls}
              {statusSelect}
            </div>
            <div className="mt-2">{groupToggle}</div>
          </details>
        </header>
        <div className="px-4 pb-8">{body}</div>
        {workspace && openRow ? (
          <EquipmentDrawer
            equipmentId={openRow}
            firmId={workspace.firmId}
            onClose={() => setOpenRow(null)}
            projectId={projectId}
            row={openDetails}
          />
        ) : null}
      </main>
    );

  return (
    <>
      {project && workspace ? (
        <ProjectActions>
          <div className="flex flex-wrap gap-2">
            <Button
              aria-label="Open the compact lookup in a small window"
              className="h-9 px-3"
              onClick={() =>
                window.open(
                  compactHref,
                  "aetos-equipment-lookup",
                  "popup,width=480,height=900",
                )
              }
              title="Open a small window you can keep beside drawings"
              type="button"
              variant="outline"
            >
              <ExternalLink aria-hidden="true" />
              Pop out
            </Button>
            <Link
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium hover:bg-muted"
              href={`/projects/${projectId}/import`}
            >
              <FileUp aria-hidden="true" className="size-4" />
              Import schedule
            </Link>
            <Button
              className="h-9 px-3"
              onClick={() => setAdding(true)}
              type="button"
            >
              <Plus aria-hidden="true" />
              Add equipment
            </Button>
          </div>
        </ProjectActions>
      ) : null}
      <div>
        {project ? (
          <section className="rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-1)]">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="flex-1">{searchBox}</div>
              {groupToggle}
              <details className="group">
                <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
                  <SlidersHorizontal aria-hidden="true" className="size-4" />
                  Filters
                  {activeFilterCount ? (
                    <span className="readout rounded-md bg-primary/10 px-1.5 text-xs text-primary">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </summary>
                <div className="reveal-wipe-panel absolute z-20 mt-2 grid w-[min(36rem,calc(100vw-3rem))] gap-3 rounded-xl border border-border bg-card p-4 shadow-[var(--shadow-1)] sm:grid-cols-2 lg:right-10">
                  {filterControls}
                  {hasFilters ? (
                    <Button
                      className="self-end"
                      onClick={clearAll}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      Clear search and filters
                    </Button>
                  ) : null}
                </div>
              </details>
            </div>
            <div
              className="mt-3 flex flex-wrap gap-1.5"
              role="group"
              aria-label="Status"
            >
              {stateOptions.map((option) => (
                <button
                  aria-pressed={state === option.value}
                  className={cn(
                    "h-8 rounded-full border px-3 text-[13px] font-medium transition",
                    state === option.value
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                  key={option.value}
                  onClick={() =>
                    update({
                      state: option.value === "all" ? undefined : option.value,
                    })
                  }
                  type="button"
                >
                  {option.value === "all" ? "All" : option.label}
                </button>
              ))}
            </div>
          </section>
        ) : null}
        {body}
      </div>
      {workspace && project ? (
        <AddEquipmentDialog
          firmId={workspace.firmId}
          onClose={() => setAdding(false)}
          open={adding}
          projectId={projectId}
        />
      ) : null}
      {workspace && openRow ? (
        <EquipmentDrawer
          equipmentId={openRow}
          firmId={workspace.firmId}
          onClose={() => setOpenRow(null)}
          projectId={projectId}
          row={openDetails}
        />
      ) : null}
    </>
  );
}

function labelFor(value: string, unassignedLabel = "Unassigned") {
  return value === UNASSIGNED ? unassignedLabel : value;
}

function FacetSelect({
  label,
  value,
  options,
  unassigned,
  unassignedLabel,
  onChange,
}: {
  label: string;
  value: string;
  options?: string[];
  unassigned?: boolean;
  unassignedLabel: string;
  onChange: (value: string | undefined) => void;
}) {
  const known = options ?? [];
  return (
    <label className="block text-xs font-medium text-muted-foreground">
      {label}
      <select
        className={cn(inputClass, "mt-1 text-foreground")}
        onChange={(event) => onChange(event.target.value || undefined)}
        value={value}
      >
        <option value="">All</option>
        {known.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
        {unassigned || value === UNASSIGNED ? (
          <option value={UNASSIGNED}>{unassignedLabel}</option>
        ) : null}
        {value && value !== UNASSIGNED && !known.includes(value) ? (
          <option value={value}>{value}</option>
        ) : null}
      </select>
    </label>
  );
}

function Results({
  result,
  compact,
  query,
  hasFilters,
  onClear,
  onShowMore,
  openRow,
  setOpenRow,
  projectId,
  onAdd,
  stale = false,
}: {
  result: Lookup | undefined;
  stale?: boolean;
  compact: boolean;
  query: string;
  hasFilters: boolean;
  onClear: () => void;
  onShowMore: () => void;
  openRow: Id<"projectEquipment"> | null;
  setOpenRow: (id: Id<"projectEquipment"> | null) => void;
  projectId: Id<"projects">;
  onAdd?: () => void;
}) {
  if (result === undefined)
    return (
      <p className="mt-6 text-sm text-muted-foreground" role="status">
        Loading equipment…
      </p>
    );
  if (result.totalRecords === 0)
    return (
      <section className="mt-6 rounded-2xl border border-dashed border-border bg-card/50 px-6 py-10 text-center">
        <h2 className="text-base font-semibold">No equipment yet</h2>
        <p className="mx-auto mt-1 max-w-md text-[13px] leading-6 text-muted-foreground">
          Start from your equipment schedule. Import a CSV export of it, or add
          items one at a time. Values become current once a named reviewer
          approves them.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:brightness-110"
            href={`/projects/${projectId}/import`}
          >
            <FileUp aria-hidden="true" className="size-4" />
            Import schedule
          </Link>
          {onAdd ? (
            <Button
              className="h-10 px-4"
              onClick={onAdd}
              type="button"
              variant="outline"
            >
              <Plus aria-hidden="true" />
              Add equipment
            </Button>
          ) : null}
        </div>
      </section>
    );
  if (result.totalMatches === 0)
    return (
      <section
        className="mt-6 rounded-xl border border-dashed border-border p-6 text-sm"
        data-testid="lookup-no-match"
      >
        <h2 className="font-semibold">No matching equipment</h2>
        <p className="mt-1 text-muted-foreground">
          {query
            ? `Nothing in this project matches “${query}”`
            : "Nothing in this project matches these filters"}
          {query && hasFilters ? " with the current filters" : ""}. This means
          the search found no record; it does not mean a value is missing.
        </p>
        {hasFilters ? (
          <Button
            className="mt-3"
            onClick={onClear}
            size="sm"
            type="button"
            variant="outline"
          >
            Clear search and filters
          </Button>
        ) : null}
      </section>
    );

  return (
    <div
      aria-busy={stale || undefined}
      className={cn(
        "mt-6 transition-opacity duration-(--duration-hover)",
        stale && "opacity-60",
      )}
    >
      <p className="text-[13px] text-muted-foreground" role="status">
        {result.totalMatches === result.totalRecords
          ? `${result.totalRecords} ${result.totalRecords === 1 ? "item" : "items"}`
          : `${result.totalMatches} of ${result.totalRecords} items match`}
        {result.hasMore ? ` · showing the first ${result.shown}` : ""}
        {result.equipmentLimited
          ? ` · only the first ${result.totalRecords} items in this project are searched`
          : ""}
      </p>
      <div className="mt-3 space-y-5">
        {result.groups.map((group) => (
          <section
            aria-label={group.label}
            className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]"
            key={group.key}
          >
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/70 bg-background/60 px-4 py-3 sm:px-5">
              <h2
                className={cn(
                  "text-[15px] font-semibold tracking-[-0.01em]",
                  group.unassigned && "text-warning",
                )}
              >
                {group.label}
              </h2>
              <p className="text-[13px] text-muted-foreground">
                <span className="readout">{group.total}</span>{" "}
                {group.total === 1 ? "item" : "items"}
                {group.attention
                  ? ` · ${group.attention} need${group.attention === 1 ? "s" : ""} attention`
                  : " · all current"}
                {group.rows.length < group.total
                  ? ` · ${group.rows.length} shown`
                  : ""}
              </p>
            </header>
            <ul className="divide-y divide-border/70">
              {group.rows.map((row) => (
                <LookupRow
                  compact={compact}
                  groupBy={result.groupBy}
                  key={row._id}
                  onOpen={() => setOpenRow(row._id)}
                  open={openRow === row._id}
                  row={row}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
      {result.hasMore ? (
        result.shown < MAX_PAGE ? (
          <Button
            className="mt-6"
            onClick={onShowMore}
            type="button"
            variant="outline"
          >
            Show more ({result.totalMatches - result.shown} more)
          </Button>
        ) : (
          <p className="mt-6 text-sm text-muted-foreground">
            Showing the first {result.shown}. Narrow the search or filters to
            see the rest.
          </p>
        )
      ) : null}
      <p className="mt-8 text-xs text-muted-foreground">
        Values are entered and approved by people in this workspace. Nothing is
        synced from another system, and source checks are made by hand.
      </p>
    </div>
  );
}

function LookupRow({
  row,
  compact,
  groupBy,
  open,
  onOpen,
}: {
  row: Row;
  compact: boolean;
  groupBy: "room" | "system";
  open: boolean;
  onOpen: () => void;
}) {
  const title = row.equipmentTag || row.equipmentType || row.description;
  const context =
    groupBy === "room"
      ? row.system || "No system"
      : row.room
        ? `${row.buildingArea ? `${row.buildingArea} › ` : ""}${row.room}`
        : "No room";
  const gaps = row.keyValues.some((item) => item.state === "no_value");
  const proposed = row.keyValues.some((item) => item.proposal);
  const sourceCheck = row.keyValues.some(
    (item) => item.state === "needs_source_check",
  );
  return (
    <li data-testid="lookup-row">
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cn(
          "group grid w-full gap-x-4 gap-y-2 px-4 py-3 text-left transition-colors hover:bg-secondary/60 sm:px-5",
          compact
            ? "grid-cols-1"
            : "grid-cols-1 md:grid-cols-[minmax(10rem,14rem)_1fr_9.5rem]",
          open && "bg-primary/[0.05]",
        )}
        onClick={onOpen}
        type="button"
      >
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="readout text-sm font-semibold group-hover:text-primary">
              {title}
            </span>
            {row.duplicateTag ? (
              <Badge tone="warning">Duplicate tag</Badge>
            ) : null}
          </span>
          <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">
            {[row.equipmentTag ? row.equipmentType : undefined, modelText(row)]
              .filter(Boolean)
              .join(" · ") || "No model selected"}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {context}
            {row.location ? ` · ${row.location}` : ""}
          </span>
        </span>
        <KeyValues compact={compact} row={row} />
        <span className="flex flex-wrap items-start gap-1.5 md:flex-col md:items-end">
          {proposed ? <Badge tone="dashed">Change proposed</Badge> : null}
          {sourceCheck ? <Badge tone="warning">Source check</Badge> : null}
          {row.missingFields.length ? (
            <Badge tone="warning">Missing {row.missingFields[0]}</Badge>
          ) : null}
          {gaps ? <Badge tone="muted">Values missing</Badge> : null}
          {!proposed && !sourceCheck && !gaps && !row.missingFields.length ? (
            <Badge tone="primary">Current</Badge>
          ) : null}
        </span>
      </button>
    </li>
  );
}

function modelText(row: Row) {
  const model = row.model;
  if (!model) return undefined;
  if (model.value !== undefined)
    return `Model ${String(model.value)}${model.state === "needs_source_check" ? " (needs source check)" : ""}`;
  if (model.proposal)
    return `Model proposed: ${String(model.proposal.value)} (not approved)`;
  return undefined;
}

function KeyValues({ row, compact }: { row: Row; compact: boolean }) {
  if (row.keyValues.length === 0)
    return (
      <span className="self-center text-[13px] text-muted-foreground">
        No approved values yet
      </span>
    );
  return (
    <dl
      className={cn(
        "grid gap-x-4 gap-y-1",
        compact ? "grid-cols-2" : "grid-cols-2 lg:grid-cols-4",
      )}
    >
      {row.keyValues.map((item) => (
        <KeyValueCell item={item} key={item.label} />
      ))}
    </dl>
  );
}

function formatValue(value: string | number | boolean, unit?: string) {
  return `${String(value)}${unit ? ` ${unit}` : ""}`;
}

function KeyValueCell({ item }: { item: KeyValue }) {
  const source = item.source;
  const sourceLine = source
    ? `${source.title} · ${source.revision || "revision not recorded"}`
    : "No cited source";
  return (
    <div className="min-w-0" data-state={item.state} title={sourceLine}>
      <dt className="truncate text-xs text-muted-foreground">{item.label}</dt>
      <dd className="flex items-baseline gap-1.5">
        {item.value !== undefined ? (
          <span
            className={cn(
              "readout text-sm font-medium",
              item.state === "needs_source_check" && "text-warning",
            )}
          >
            {formatValue(item.value, item.unit)}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
        {item.proposal ? (
          <span className="truncate text-xs text-primary">
            → {formatValue(item.proposal.value, item.proposal.unit)}
          </span>
        ) : null}
      </dd>
    </div>
  );
}

function Badge({
  tone,
  children,
}: {
  tone: "primary" | "warning" | "dashed" | "muted";
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs leading-4 font-medium whitespace-nowrap",
        tone === "primary" && "border-primary/40 text-primary",
        tone === "warning" && "border-warning/50 text-warning",
        tone === "dashed" && "border-dashed border-muted-foreground/60",
        tone === "muted" && "border-transparent bg-muted text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}
