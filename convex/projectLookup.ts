import { v, type Infer } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { requireProjectAccess } from "./access";
import { getMissingFields } from "./projectRegister";
import {
  MAX_KEY_VALUES,
  MODEL_FIELDS,
  keyValuesForType,
} from "./lookupKeyValues";

/** Filter value meaning "records with no room / system / area / discipline". */
export const UNASSIGNED = "__unassigned__";

const MAX_EQUIPMENT = 500;
const MAX_ROWS_READ = 4000;
const DEFAULT_PAGE = 50;
const MAX_PAGE = 200;

const sourceStatus = v.union(
  v.literal("available"),
  v.literal("unverified"),
  v.literal("missing"),
  v.literal("inaccessible"),
  v.literal("superseded"),
);
const valueState = v.union(
  v.literal("current"),
  v.literal("needs_source_check"),
  v.literal("proposed"),
  v.literal("no_value"),
);
const stateFilter = v.union(
  v.literal("all"),
  v.literal("attention"),
  v.literal("proposed"),
  v.literal("needs_source_check"),
  v.literal("gaps"),
  v.literal("current"),
);
const specValue = v.union(v.string(), v.number(), v.boolean());
const sourceSummary = v.object({
  title: v.string(),
  revision: v.optional(v.string()),
  citation: v.optional(v.string()),
  status: sourceStatus,
  checkedAt: v.optional(v.number()),
});
const keyValue = v.object({
  label: v.string(),
  field: v.optional(v.string()),
  state: valueState,
  value: v.optional(specValue),
  unit: v.optional(v.string()),
  source: v.optional(sourceSummary),
  approvedAt: v.optional(v.number()),
  proposal: v.optional(
    v.object({
      value: specValue,
      unit: v.optional(v.string()),
      hasSource: v.boolean(),
    }),
  ),
});
const row = v.object({
  _id: v.id("projectEquipment"),
  equipmentTag: v.optional(v.string()),
  discipline: v.optional(v.string()),
  equipmentType: v.optional(v.string()),
  description: v.optional(v.string()),
  buildingArea: v.optional(v.string()),
  room: v.optional(v.string()),
  system: v.optional(v.string()),
  location: v.optional(v.string()),
  typeGroup: v.string(),
  model: v.optional(keyValue),
  keyValues: v.array(keyValue),
  missingFields: v.array(v.string()),
  duplicateTag: v.boolean(),
  hasProposal: v.boolean(),
  needsSourceCheck: v.boolean(),
  hasGaps: v.boolean(),
});
const group = v.object({
  key: v.string(),
  label: v.string(),
  unassigned: v.boolean(),
  total: v.number(),
  attention: v.number(),
  rows: v.array(row),
});

type KeyValue = Infer<typeof keyValue>;
type Row = Infer<typeof row>;
type Revision = Doc<"projectSpecRevisions">;
type SourceSummary = Infer<typeof sourceSummary>;

function clean(value: string | undefined) {
  const result = value?.trim();
  return result ? result : undefined;
}

function sortText(a: string, b: string) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

function withoutHaystack<T extends { haystack: string }>(item: T) {
  const result: Omit<T, "haystack"> & { haystack?: string } = { ...item };
  delete result.haystack;
  return result;
}

function formatValue(value: string | number | boolean, unit?: string) {
  return `${String(value)}${unit ? ` ${unit}` : ""}`;
}

/**
 * Bounded, permission-scoped room/system lookup over a project's equipment.
 * Every value shown is either an approved revision (with its source's latest
 * human check) or clearly labelled as a proposal; nothing is inferred.
 */
export const search = query({
  args: {
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    text: v.optional(v.string()),
    discipline: v.optional(v.string()),
    buildingArea: v.optional(v.string()),
    room: v.optional(v.string()),
    system: v.optional(v.string()),
    state: v.optional(stateFilter),
    groupBy: v.optional(v.union(v.literal("room"), v.literal("system"))),
    limit: v.optional(v.number()),
  },
  returns: v.object({
    totalRecords: v.number(),
    totalMatches: v.number(),
    shown: v.number(),
    hasMore: v.boolean(),
    equipmentLimited: v.boolean(),
    groupBy: v.union(v.literal("room"), v.literal("system")),
    groups: v.array(group),
    facets: v.object({
      disciplines: v.array(v.string()),
      buildingAreas: v.array(v.string()),
      rooms: v.array(v.string()),
      systems: v.array(v.string()),
      unassigned: v.object({
        discipline: v.boolean(),
        buildingArea: v.boolean(),
        room: v.boolean(),
        system: v.boolean(),
      }),
    }),
  }),
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "view");
    const text = clean(args.text);
    if (text && text.length > 200) throw new Error("INVALID_SEARCH");
    const limit = Math.min(
      Math.max(Math.floor(args.limit ?? DEFAULT_PAGE), 1),
      MAX_PAGE,
    );
    const groupBy = args.groupBy ?? "room";

    const equipment = await ctx.db
      .query("projectEquipment")
      .withIndex("by_firm_and_project", (q) =>
        q.eq("firmId", args.firmId).eq("projectId", args.projectId),
      )
      .take(MAX_EQUIPMENT + 1);
    const equipmentLimited = equipment.length > MAX_EQUIPMENT;
    if (equipmentLimited) equipment.length = MAX_EQUIPMENT;

    const scoped = <T extends { firmId: Id<"firms"> }>(rows: T[]) => {
      if (rows.length > MAX_ROWS_READ) throw new Error("LOOKUP_LIMIT_REACHED");
      return rows.filter((item) => item.firmId === args.firmId);
    };
    const [revisions, approvals, checks, sources, openChanges] =
      await Promise.all([
        ctx.db
          .query("projectSpecRevisions")
          .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
          .take(MAX_ROWS_READ + 1)
          .then(scoped),
        ctx.db
          .query("projectSpecApprovals")
          .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
          .take(MAX_ROWS_READ + 1)
          .then(scoped),
        ctx.db
          .query("projectSourceChecks")
          .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
          .take(MAX_ROWS_READ + 1)
          .then(scoped),
        ctx.db
          .query("projectSources")
          .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
          .take(MAX_ROWS_READ + 1)
          .then(scoped),
        // INC-005 proposals awaiting review show as Proposed, like drafts.
        ctx.db
          .query("projectChangeProposals")
          .withIndex("by_project_and_status", (q) =>
            q.eq("projectId", args.projectId).eq("status", "pending"),
          )
          .take(MAX_ROWS_READ + 1)
          .then(scoped),
      ]);
    const openChange = new Map<string, Doc<"projectChangeProposals">>();
    for (const change of openChanges) {
      if (change.kind !== "specification") continue;
      const key = `${change.equipmentId}|${change.field}`;
      const previous = openChange.get(key);
      if (!previous || change.updatedAt > previous.updatedAt)
        openChange.set(key, change);
    }

    // Latest human check per source; no check means unverified.
    const latestCheck = new Map<
      Id<"projectSources">,
      Doc<"projectSourceChecks">
    >();
    for (const check of checks) {
      const previous = latestCheck.get(check.sourceId);
      if (!previous || check._creationTime > previous._creationTime)
        latestCheck.set(check.sourceId, check);
    }
    const sourceSummaries = new Map<Id<"projectSources">, SourceSummary>();
    for (const source of sources) {
      const check = latestCheck.get(source._id);
      sourceSummaries.set(source._id, {
        title: source.title,
        revision: source.revision,
        citation: source.citation,
        status: check?.status ?? "unverified",
        checkedAt: check?.checkedAt,
      });
    }

    const revisionsByEquipment = new Map<string, Revision[]>();
    for (const revision of revisions) {
      const list = revisionsByEquipment.get(revision.equipmentId) ?? [];
      list.push(revision);
      revisionsByEquipment.set(revision.equipmentId, list);
    }
    const revisionById = new Map(revisions.map((item) => [item._id, item]));
    // Latest approval per equipment+field is the current value.
    const currentApproval = new Map<string, Doc<"projectSpecApprovals">>();
    for (const approval of approvals) {
      const key = `${approval.equipmentId}|${approval.field}`;
      const previous = currentApproval.get(key);
      if (!previous || approval._creationTime > previous._creationTime)
        currentApproval.set(key, approval);
    }
    const approvedRevisionIds = new Set(approvals.map((a) => a.revisionId));

    const tagCounts = new Map<string, number>();
    for (const record of equipment) {
      const tag = record.equipmentTag?.toLowerCase();
      if (tag) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }

    function fieldValue(
      equipmentId: Id<"projectEquipment">,
      field: string,
      label: string,
    ): KeyValue {
      const approval = currentApproval.get(`${equipmentId}|${field}`);
      const current = approval
        ? revisionById.get(approval.revisionId)
        : undefined;
      const pending = (revisionsByEquipment.get(equipmentId) ?? [])
        .filter(
          (item) =>
            item.field === field &&
            !approvedRevisionIds.has(item._id) &&
            (!current || item._creationTime > current._creationTime),
        )
        .sort((a, b) => b._creationTime - a._creationTime)[0];
      const change = openChange.get(`${equipmentId}|${field}`);
      const latest =
        change && (!pending || change.updatedAt > pending._creationTime)
          ? change
          : pending;
      const proposal = latest
        ? {
            value: latest.value,
            unit: latest.unit,
            hasSource: Boolean(latest.sourceId),
          }
        : undefined;
      if (current) {
        const source = current.sourceId
          ? sourceSummaries.get(current.sourceId)
          : undefined;
        return {
          label,
          field,
          state:
            source?.status === "available" ? "current" : "needs_source_check",
          value: current.value,
          unit: current.unit,
          source,
          approvedAt: approval?.reviewedAt,
          proposal,
        };
      }
      if (proposal) return { label, field, state: "proposed", proposal };
      return { label, field, state: "no_value" };
    }

    const rows: (Row & { haystack: string })[] = equipment.map((record) => {
      const own = revisionsByEquipment.get(record._id) ?? [];
      const fields = new Set(own.map((item) => item.field));
      for (const change of openChanges)
        if (
          change.equipmentId === record._id &&
          change.kind === "specification"
        )
          fields.add(change.field);
      const config = keyValuesForType(record.equipmentType);
      const keyValues: KeyValue[] = config
        ? config.keyValues.map((definition) => {
            const candidates = definition.fields.filter((f) => fields.has(f));
            const approved = candidates.find((f) =>
              currentApproval.has(`${record._id}|${f}`),
            );
            const field = approved ?? candidates[0];
            return field
              ? fieldValue(record._id, field, definition.label)
              : { label: definition.label, state: "no_value" as const };
          })
        : [...fields]
            .filter(
              (f) =>
                !MODEL_FIELDS.includes(f) &&
                currentApproval.has(`${record._id}|${f}`),
            )
            .sort(sortText)
            .slice(0, MAX_KEY_VALUES)
            .map((f) =>
              fieldValue(record._id, f, f[0].toUpperCase() + f.slice(1)),
            );
      const modelField = MODEL_FIELDS.find((f) => fields.has(f));
      const model = modelField
        ? fieldValue(record._id, modelField, "Model")
        : undefined;

      const everyField = [...fields].map((f) => fieldValue(record._id, f, f));
      const missing = getMissingFields(record);
      const hasProposal = everyField.some((item) => item.proposal);
      const needsSourceCheck = everyField.some(
        (item) => item.state === "needs_source_check",
      );
      const hasGaps =
        missing.length > 0 ||
        keyValues.length === 0 ||
        keyValues.some((item) => item.state === "no_value");
      const duplicateTag = record.equipmentTag
        ? (tagCounts.get(record.equipmentTag.toLowerCase()) ?? 0) > 1
        : false;
      const approvedText = everyField
        .filter((item) => item.value !== undefined)
        .map((item) => `${item.field} ${formatValue(item.value!, item.unit)}`);
      const haystack = [
        record.equipmentTag,
        record.equipmentType,
        record.description,
        record.discipline,
        record.buildingArea,
        record.room,
        record.system,
        record.location,
        ...approvedText,
      ]
        .filter(Boolean)
        .join(" \u0001 ")
        .toLowerCase();
      return {
        _id: record._id,
        equipmentTag: record.equipmentTag,
        discipline: record.discipline,
        equipmentType: record.equipmentType,
        description: record.description,
        buildingArea: record.buildingArea,
        room: record.room,
        system: record.system,
        location: record.location,
        typeGroup: config?.type ?? "Other",
        model,
        keyValues,
        missingFields: missing,
        duplicateTag,
        hasProposal,
        needsSourceCheck,
        hasGaps,
        haystack,
      };
    });

    const distinct = (values: (string | undefined)[]) =>
      [...new Set(values.filter((x): x is string => Boolean(x)))].sort(
        sortText,
      );
    const facets = {
      disciplines: distinct(equipment.map((r) => r.discipline)),
      buildingAreas: distinct(equipment.map((r) => r.buildingArea)),
      rooms: distinct(equipment.map((r) => r.room)),
      systems: distinct(equipment.map((r) => r.system)),
      unassigned: {
        discipline: equipment.some((r) => !r.discipline),
        buildingArea: equipment.some((r) => !r.buildingArea),
        room: equipment.some((r) => !r.room),
        system: equipment.some((r) => !r.system),
      },
    };

    const matchesFacet = (value: string | undefined, filter?: string) => {
      const wanted = clean(filter);
      if (!wanted) return true;
      if (wanted === UNASSIGNED) return !value;
      return value?.toLowerCase() === wanted.toLowerCase();
    };
    const tokens = text ? text.toLowerCase().split(/\s+/) : [];
    const state = args.state ?? "all";
    const matches = rows.filter((item) => {
      if (!matchesFacet(item.discipline, args.discipline)) return false;
      if (!matchesFacet(item.buildingArea, args.buildingArea)) return false;
      if (!matchesFacet(item.room, args.room)) return false;
      if (!matchesFacet(item.system, args.system)) return false;
      if (!tokens.every((token) => item.haystack.includes(token))) return false;
      const attention =
        item.hasProposal || item.needsSourceCheck || item.hasGaps;
      switch (state) {
        case "attention":
          return attention;
        case "proposed":
          return item.hasProposal;
        case "needs_source_check":
          return item.needsSourceCheck;
        case "gaps":
          return item.hasGaps;
        case "current":
          return !attention;
        default:
          return true;
      }
    });

    const groupOf = (item: Row) => {
      if (groupBy === "system")
        return item.system
          ? {
              key: `s:${item.system.toLowerCase()}`,
              label: item.system,
              unassigned: false,
            }
          : {
              key: "s:unassigned",
              label: "Unassigned system",
              unassigned: true,
            };
      if (!item.room)
        return {
          key: "r:unassigned",
          label: "Unassigned location",
          unassigned: true,
        };
      const label = item.buildingArea
        ? `${item.buildingArea} › ${item.room}`
        : item.room;
      return { key: `r:${label.toLowerCase()}`, label, unassigned: false };
    };
    const grouped = new Map<
      string,
      { key: string; label: string; unassigned: boolean; rows: typeof matches }
    >();
    for (const item of matches) {
      const info = groupOf(item);
      const entry = grouped.get(info.key) ?? { ...info, rows: [] };
      entry.rows.push(item);
      grouped.set(info.key, entry);
    }
    const orderedGroups = [...grouped.values()].sort((a, b) =>
      a.unassigned !== b.unassigned
        ? a.unassigned
          ? 1
          : -1
        : sortText(a.label, b.label),
    );
    for (const entry of orderedGroups)
      entry.rows.sort((a, b) =>
        sortText(
          a.equipmentTag || a.equipmentType || a.description || "",
          b.equipmentTag || b.equipmentType || b.description || "",
        ),
      );

    // Page through the ordered rows; group totals describe the full match set.
    let remaining = limit;
    const groups = [];
    for (const entry of orderedGroups) {
      if (remaining <= 0) break;
      const pageRows = entry.rows.slice(0, remaining);
      remaining -= pageRows.length;
      groups.push({
        key: entry.key,
        label: entry.label,
        unassigned: entry.unassigned,
        total: entry.rows.length,
        attention: entry.rows.filter(
          (item) => item.hasProposal || item.needsSourceCheck || item.hasGaps,
        ).length,
        rows: pageRows.map(withoutHaystack),
      });
    }
    const shown = limit - remaining;
    return {
      totalRecords: equipment.length,
      totalMatches: matches.length,
      shown,
      hasMore: matches.length > shown,
      equipmentLimited,
      groupBy,
      groups,
      facets,
    };
  },
});
