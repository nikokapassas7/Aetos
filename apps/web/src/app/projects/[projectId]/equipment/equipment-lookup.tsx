"use client";

import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ExternalLink, Search, X } from "lucide-react";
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
import {
  NoWorkspace,
  PageHeading,
  SignedInOnly,
  WorkspaceShell,
} from "@/components/workspace-shell";
import { ProjectTabs } from "../project-tabs";
import { cn } from "@/lib/utils";
import { EquipmentSpecifications } from "../equipment-specifications";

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
  return (
    <SignedInOnly>
      <LookupContent />
    </SignedInOnly>
  );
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
  const result = useQuery(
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
  const [openRow, setOpenRow] = useState<Id<"projectEquipment"> | null>(null);

  if (workspace === null) return <NoWorkspace />;

  const hasFilters =
    Boolean(q) || Object.values(filters).some(Boolean) || state !== "all";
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
        className={cn(inputClass, "h-10 pr-9 pl-9")}
        maxLength={200}
        onChange={(event) => setText(event.target.value)}
        placeholder="Tag, type, model, room, system or value"
        type="search"
        value={text}
      />
      {text ? (
        <button
          aria-label="Clear search"
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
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
    </>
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
            "rounded-md px-3 py-1.5 text-xs font-medium",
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
      firmId={workspace.firmId}
      hasFilters={hasFilters}
      onClear={clearAll}
      onShowMore={() =>
        update({ limit: String(Math.min(limit + PAGE_SIZE, MAX_PAGE)) })
      }
      openRow={openRow}
      projectId={projectId}
      query={q}
      result={result}
      setOpenRow={setOpenRow}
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
            <div className="mt-2 grid grid-cols-2 gap-2">{filterControls}</div>
            <div className="mt-2">{groupToggle}</div>
          </details>
        </header>
        <div className="px-4 pb-8">{body}</div>
      </main>
    );

  return (
    <WorkspaceShell
      active="projects"
      crumbs={[
        { label: "Projects", href: "/projects" },
        { label: project?.name ?? "Project", href: `/projects/${projectId}` },
        { label: "Equipment lookup" },
      ]}
    >
      <div className="max-w-6xl">
        <PageHeading
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() =>
                  window.open(
                    compactHref,
                    "aetos-equipment-lookup",
                    "popup,width=480,height=900",
                  )
                }
                type="button"
                variant="outline"
              >
                <ExternalLink aria-hidden="true" />
                Open compact view
              </Button>
              <Link
                className="inline-flex h-8 items-center rounded-lg border border-border px-2.5 text-sm font-medium hover:bg-muted"
                href={`/projects/${projectId}/register`}
              >
                Equipment register
              </Link>
            </div>
          }
          description="Find the current approved equipment and key values by room, system, tag or type, with the document and revision each value came from."
          eyebrow={project?.name}
          title="Equipment lookup"
        />
        <ProjectTabs projectId={projectId} />
        {project ? (
          <section className="mt-6 space-y-3 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-1)]">
            {searchBox}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {filterControls}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              {groupToggle}
              {hasFilters ? (
                <Button
                  onClick={clearAll}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  Clear search and filters
                </Button>
              ) : null}
            </div>
          </section>
        ) : null}
        {body}
      </div>
    </WorkspaceShell>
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
  firmId,
  projectId,
}: {
  result: Lookup | undefined;
  compact: boolean;
  query: string;
  hasFilters: boolean;
  onClear: () => void;
  onShowMore: () => void;
  openRow: Id<"projectEquipment"> | null;
  setOpenRow: (id: Id<"projectEquipment"> | null) => void;
  firmId: Id<"firms">;
  projectId: Id<"projects">;
}) {
  if (result === undefined)
    return (
      <p className="mt-6 text-sm text-muted-foreground" role="status">
        Loading equipment…
      </p>
    );
  if (result.totalRecords === 0)
    return (
      <section className="mt-6 rounded-xl border border-dashed border-border p-6 text-sm">
        <h2 className="font-semibold">No equipment in this project yet</h2>
        <p className="mt-1 text-muted-foreground">
          Add equipment in the register, then it can be looked up here.
        </p>
        <Link
          className="mt-3 inline-block text-primary underline"
          href={`/projects/${projectId}/register`}
        >
          Go to the equipment register
        </Link>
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
    <div className="mt-6">
      <p className="text-sm text-muted-foreground" role="status">
        {result.totalMatches === result.totalRecords
          ? `${result.totalRecords} ${result.totalRecords === 1 ? "record" : "records"}`
          : `${result.totalMatches} of ${result.totalRecords} records match`}
        {result.hasMore ? ` · showing the first ${result.shown}` : ""}
        {result.equipmentLimited
          ? " · this pilot looks up the first 500 records in a project"
          : ""}
      </p>
      <div className="mt-4 space-y-6">
        {result.groups.map((group) => (
          <section aria-label={group.label} key={group.key}>
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2">
              <h2
                className={cn(
                  "text-[15px] font-semibold tracking-[-0.02em]",
                  group.unassigned && "text-warning",
                )}
              >
                {group.label}
              </h2>
              <p className="text-xs text-muted-foreground">
                {group.total} {group.total === 1 ? "record" : "records"}
                {group.attention
                  ? ` · ${group.attention} need${group.attention === 1 ? "s" : ""} attention`
                  : " · all current"}
                {group.rows.length < group.total
                  ? ` · ${group.rows.length} shown`
                  : ""}
              </p>
            </div>
            <ul className="mt-2 divide-y divide-border">
              {group.rows.map((row) => (
                <LookupRow
                  compact={compact}
                  firmId={firmId}
                  groupBy={result.groupBy}
                  key={row._id}
                  onToggle={() =>
                    setOpenRow(openRow === row._id ? null : row._id)
                  }
                  open={openRow === row._id}
                  projectId={projectId}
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
        Values here are entered and approved by people in this workspace.
        Nothing is synced from another system, and source checks are made by
        hand; the date shown is the last human check.
      </p>
    </div>
  );
}

function LookupRow({
  row,
  compact,
  groupBy,
  open,
  onToggle,
  firmId,
  projectId,
}: {
  row: Row;
  compact: boolean;
  groupBy: "room" | "system";
  open: boolean;
  onToggle: () => void;
  firmId: Id<"firms">;
  projectId: Id<"projects">;
}) {
  const title = row.equipmentTag || row.equipmentType || row.description;
  const context =
    groupBy === "room"
      ? row.system
        ? `System: ${row.system}`
        : "No system assigned"
      : row.room
        ? `${row.buildingArea ? `${row.buildingArea} › ` : ""}${row.room}`
        : "No room assigned";
  const detailsId = `lookup-details-${row._id}`;
  return (
    <li className="py-3" data-testid="lookup-row">
      <div
        className={cn(
          "grid gap-3",
          !compact && "lg:grid-cols-[minmax(12rem,16rem)_1fr_auto]",
        )}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="font-semibold">{title}</h3>
            {row.duplicateTag ? (
              <Badge tone="warning">Duplicate tag</Badge>
            ) : null}
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {[row.equipmentTag ? row.equipmentType : undefined, modelText(row)]
              .filter(Boolean)
              .join(" · ") || "No model selected"}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {context}
            {row.location ? ` · ${row.location}` : ""}
          </p>
          {row.missingFields.length ? (
            <p className="mt-1 text-xs text-warning">
              Missing: {row.missingFields.join(", ")}
            </p>
          ) : null}
        </div>
        <KeyValues compact={compact} row={row} />
        <div className={cn("flex items-start", !compact && "lg:justify-end")}>
          <Button
            aria-controls={detailsId}
            aria-expanded={open}
            onClick={onToggle}
            size="sm"
            type="button"
            variant="outline"
          >
            {open ? "Close details" : "Details & history"}
          </Button>
        </div>
      </div>
      {open ? (
        <div id={detailsId}>
          <EquipmentSpecifications
            equipmentId={row._id}
            firmId={firmId}
            projectId={projectId}
          />
        </div>
      ) : null}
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
      <p className="text-sm text-muted-foreground">
        No approved values yet
        {row.typeGroup === "Other" ? " for this type" : ""}.
      </p>
    );
  return (
    <dl
      className={cn(
        "grid gap-2",
        compact ? "grid-cols-2" : "grid-cols-2 xl:grid-cols-4",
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

function formatDate(time: number) {
  return new Date(time).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function KeyValueCell({ item }: { item: KeyValue }) {
  const source = item.source;
  const sourceLine = source
    ? `${source.title} · ${source.revision || "revision not recorded"}`
    : undefined;
  return (
    <div
      className="rounded-lg border border-border bg-background px-2.5 py-2"
      data-state={item.state}
    >
      <dt className="text-[11px] text-muted-foreground">{item.label}</dt>
      <dd className="mt-0.5">
        {item.value !== undefined ? (
          <span className="text-sm font-semibold">
            {formatValue(item.value, item.unit)}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
        <div className="mt-1">
          <StateBadge state={item.state} />
        </div>
        {sourceLine ? (
          <p
            className="mt-1 truncate text-[11px] text-muted-foreground"
            title={[sourceLine, source?.citation].filter(Boolean).join(" · ")}
          >
            {sourceLine}
          </p>
        ) : null}
        {source ? (
          <p className="text-[11px] text-muted-foreground">
            {source.checkedAt
              ? `Source ${source.status} · checked ${formatDate(source.checkedAt)}`
              : "Source never checked"}
          </p>
        ) : item.value !== undefined ? (
          <p className="text-[11px] text-warning">No cited source</p>
        ) : null}
        {item.proposal ? (
          <p className="mt-1 text-[11px]">
            Proposed:{" "}
            <strong>
              {formatValue(item.proposal.value, item.proposal.unit)}
            </strong>{" "}
            <span className="text-muted-foreground">
              {item.proposal.hasSource
                ? "· not approved"
                : "· no cited source, not approved"}
            </span>
          </p>
        ) : null}
      </dd>
    </div>
  );
}

const stateLabels: Record<KeyValue["state"], string> = {
  current: "Current",
  needs_source_check: "Needs source check",
  proposed: "Proposed only",
  no_value: "No value",
};

function StateBadge({ state }: { state: KeyValue["state"] }) {
  return (
    <Badge
      tone={
        state === "current"
          ? "primary"
          : state === "needs_source_check"
            ? "warning"
            : state === "proposed"
              ? "dashed"
              : "muted"
      }
    >
      {stateLabels[state]}
    </Badge>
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
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] leading-4 font-medium whitespace-nowrap",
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
