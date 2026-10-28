import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireProjectAccess } from "./access";
import { parseCsv } from "./csv";
import { MAX_LENGTHS, normalizeEquipmentFields } from "./projectRegister";

// Project equipment schedule import (INC-003). Rows are classified on the
// server, ambiguous matches need an explicit human choice, and every source
// row is kept with its original headers and values.

export const IMPORT_FIELDS = [
  "sourceKey",
  "equipmentTag",
  "discipline",
  "equipmentType",
  "description",
  "buildingArea",
  "room",
  "system",
  "location",
] as const;
type ImportField = (typeof IMPORT_FIELDS)[number];
type RowFields = Partial<Record<ImportField, string>>;
type RowKind = "new" | "match" | "already_imported" | "ambiguous" | "invalid";
type ClassifiedRow = {
  rowNumber: number;
  kind: RowKind;
  fields: RowFields;
  sourceValues: string[];
  fingerprint: string;
  errors: string[];
  equipment?: ReturnType<typeof candidateSummary>;
  differences?: string[];
  candidates: Array<ReturnType<typeof candidateSummary>>;
};

const MAX_SOURCE_KEY = 120;
const MAX_FILE_NAME = 255;
const MAX_EXISTING_EQUIPMENT = 5000;

const mappingValidator = v.array(
  v.object({ field: v.string(), column: v.string() }),
);
const resolutionValidator = v.array(
  v.object({
    rowNumber: v.number(),
    action: v.union(
      v.literal("create"),
      v.literal("link"),
      v.literal("skip"),
      v.literal("leave"),
    ),
    equipmentId: v.optional(v.id("projectEquipment")),
  }),
);

type Mapping = Array<{ field: string; column: string }>;

// Two FNV-1a passes with different offsets: a compact, deterministic key for
// "this exact source row was imported before". Matches are re-checked against
// the stored raw values, so a collision cannot link the wrong row.
function fingerprint(headers: string[], values: string[]) {
  const text = headers
    .map((header, index) => `${header}\u0000${values[index] ?? ""}`)
    .join("\u0001");
  let a = 0x811c9dc5;
  let b = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 0x01000193) >>> 0;
    b = Math.imul(b ^ code, 0x01000193 ^ 0x2f) >>> 0;
  }
  return `${text.length.toString(36)}-${a.toString(16)}${b.toString(16)}`;
}

function sameValues(a: string[], b: string[]) {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function equipmentLabel(record: Doc<"projectEquipment">) {
  return (
    record.equipmentTag || record.equipmentType || record.description || ""
  );
}

function candidateSummary(record: Doc<"projectEquipment">) {
  return {
    _id: record._id,
    label: equipmentLabel(record),
    equipmentType: record.equipmentType,
    buildingArea: record.buildingArea,
    room: record.room,
    system: record.system,
    location: record.location,
  };
}

function validateMapping(headers: string[], mapping: Mapping) {
  const errors: string[] = [];
  const columns = new Map<ImportField, number>();
  for (const { field, column } of mapping) {
    if (!column) continue;
    if (!(IMPORT_FIELDS as readonly string[]).includes(field)) {
      errors.push(`Unknown project field “${field}”.`);
      continue;
    }
    if (columns.has(field as ImportField)) {
      errors.push(`Map only one column to ${field}.`);
      continue;
    }
    const index = headers.indexOf(column);
    if (index < 0) errors.push(`Column “${column}” is not in the file.`);
    else columns.set(field as ImportField, index);
  }
  if (!columns.has("equipmentType") && !columns.has("description"))
    errors.push(
      "Map an equipment type or description column so every record can be identified.",
    );
  return { columns, errors };
}

function readRow(columns: Map<ImportField, number>, values: string[]) {
  const fields: RowFields = {};
  for (const [field, index] of columns) {
    const value = (values[index] ?? "").trim();
    if (value) fields[field] = value;
  }
  return fields;
}

function rowErrors(fields: RowFields) {
  const errors: string[] = [];
  if (!fields.equipmentType && !fields.description)
    errors.push("Needs an equipment type or description.");
  for (const [field, maxLength] of Object.entries(MAX_LENGTHS)) {
    const value = fields[field as ImportField];
    if (value && value.length > maxLength)
      errors.push(`${field} is longer than ${maxLength} characters.`);
  }
  if (fields.sourceKey && fields.sourceKey.length > MAX_SOURCE_KEY)
    errors.push(`Source ID is longer than ${MAX_SOURCE_KEY} characters.`);
  return errors;
}

function differences(fields: RowFields, record: Doc<"projectEquipment">) {
  return (Object.keys(MAX_LENGTHS) as Array<keyof typeof MAX_LENGTHS>).filter(
    (field) => fields[field] !== undefined && fields[field] !== record[field],
  );
}

async function priorImportedRow(
  ctx: QueryCtx,
  projectId: Id<"projects">,
  index: "by_project_and_fingerprint" | "by_project_and_source_key",
  value: string,
  rawValues?: string[],
) {
  const rows =
    index === "by_project_and_fingerprint"
      ? await ctx.db
          .query("projectImportRows")
          .withIndex(index, (q) =>
            q.eq("projectId", projectId).eq("fingerprint", value),
          )
          .take(20)
      : await ctx.db
          .query("projectImportRows")
          .withIndex(index, (q) =>
            q.eq("projectId", projectId).eq("sourceKey", value),
          )
          .take(20);
  for (const row of rows) {
    if (!row.equipmentId) continue;
    if (rawValues && !sameValues(row.sourceValues, rawValues)) continue;
    const record = await ctx.db.get(row.equipmentId);
    if (record && record.projectId === projectId) return record;
  }
  return null;
}

async function classify(
  ctx: QueryCtx,
  projectId: Id<"projects">,
  csv: string,
  mapping: Mapping,
) {
  const parsed = parseCsv(csv);
  const { columns, errors: mappingErrors } = validateMapping(
    parsed.headers,
    mapping,
  );
  const fileErrors = [...parsed.errors, ...mappingErrors];
  const mappedIndexes = new Set(columns.values());
  const unmappedColumns = parsed.headers.filter(
    (_, index) => !mappedIndexes.has(index),
  );
  if (fileErrors.length)
    return { headers: parsed.headers, unmappedColumns, fileErrors, rows: [] };

  const existing = await ctx.db
    .query("projectEquipment")
    .withIndex("by_project", (q) => q.eq("projectId", projectId))
    .take(MAX_EXISTING_EQUIPMENT);
  const byTag = new Map<string, Doc<"projectEquipment">[]>();
  for (const record of existing) {
    const tag = record.equipmentTag?.toLowerCase();
    if (tag) byTag.set(tag, [...(byTag.get(tag) ?? []), record]);
  }

  const seen = new Map<string, number>();
  const rows: ClassifiedRow[] = [];
  for (const [index, values] of parsed.rows.entries()) {
    const rowNumber = index + 2;
    const fields = readRow(columns, values);
    const errors = rowErrors(fields);
    const duplicateKey = fields.sourceKey
      ? `source:${fields.sourceKey.toLowerCase()}`
      : fields.equipmentTag
        ? [fields.equipmentTag, fields.buildingArea ?? "", fields.room ?? ""]
            .join("|")
            .toLowerCase()
        : null;
    if (duplicateKey) {
      const earlier = seen.get(duplicateKey);
      if (earlier)
        errors.push(
          fields.sourceKey
            ? `Repeats the source ID on row ${earlier}.`
            : `Repeats the tag, area and room on row ${earlier}.`,
        );
      else seen.set(duplicateKey, rowNumber);
    }
    const rowFingerprint = fingerprint(parsed.headers, values);
    const base = {
      rowNumber,
      fields,
      sourceValues: values,
      fingerprint: rowFingerprint,
      errors,
    };
    if (errors.length) {
      rows.push({ ...base, kind: "invalid", candidates: [] });
      continue;
    }
    const previous = await priorImportedRow(
      ctx,
      projectId,
      "by_project_and_fingerprint",
      rowFingerprint,
      values,
    );
    if (previous) {
      rows.push({
        ...base,
        kind: "already_imported",
        equipment: candidateSummary(previous),
        candidates: [],
      });
      continue;
    }
    const sourceMatch = fields.sourceKey
      ? await priorImportedRow(
          ctx,
          projectId,
          "by_project_and_source_key",
          fields.sourceKey,
        )
      : null;
    if (sourceMatch) {
      rows.push({
        ...base,
        kind: "match",
        equipment: candidateSummary(sourceMatch),
        differences: differences(fields, sourceMatch),
        candidates: [],
      });
      continue;
    }
    const candidates = fields.equipmentTag
      ? (byTag.get(fields.equipmentTag.toLowerCase()) ?? [])
      : [];
    rows.push({
      ...base,
      kind: candidates.length ? "ambiguous" : "new",
      candidates: candidates.slice(0, 10).map(candidateSummary),
    });
  }
  return { headers: parsed.headers, unmappedColumns, fileErrors, rows };
}

function countKinds(rows: Array<{ kind: RowKind }>) {
  const counts: Record<RowKind, number> = {
    new: 0,
    match: 0,
    already_imported: 0,
    ambiguous: 0,
    invalid: 0,
  };
  for (const row of rows) counts[row.kind] += 1;
  return counts;
}

export const preview = query({
  args: {
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    csv: v.string(),
    mapping: mappingValidator,
  },
  handler: async (ctx, args) => {
    await requireProjectAccess(ctx, args.firmId, args.projectId, "edit");
    const result = await classify(ctx, args.projectId, args.csv, args.mapping);
    return {
      valid: result.fileErrors.length === 0,
      headers: result.headers,
      unmappedColumns: result.unmappedColumns,
      fileErrors: result.fileErrors,
      counts: countKinds(result.rows),
      rows: result.rows.map((row) => ({
        rowNumber: row.rowNumber,
        kind: row.kind,
        fields: row.fields,
        sourceValues: row.sourceValues,
        errors: row.errors,
        equipment: row.equipment,
        differences: row.differences ?? [],
        candidates: row.candidates,
      })),
    };
  },
});

async function createFromFields(
  ctx: MutationCtx,
  scope: { firmId: Id<"firms">; projectId: Id<"projects">; actor: string },
  fields: RowFields,
) {
  const equipmentFields = { ...fields };
  delete equipmentFields.sourceKey;
  const normalized = normalizeEquipmentFields(equipmentFields);
  const now = Date.now();
  return ctx.db.insert("projectEquipment", {
    firmId: scope.firmId,
    projectId: scope.projectId,
    ...normalized,
    createdBy: scope.actor,
    createdAt: now,
    updatedAt: now,
  });
}

async function recordEvent(
  ctx: MutationCtx,
  scope: { firmId: Id<"firms">; projectId: Id<"projects">; actor: string },
  equipmentId: Id<"projectEquipment">,
  action: "created" | "import_row_linked",
  importRowId: Id<"projectImportRows">,
) {
  await ctx.db.insert("projectEquipmentEvents", {
    firmId: scope.firmId,
    projectId: scope.projectId,
    equipmentId,
    action,
    importRowId,
    actor: scope.actor,
    occurredAt: Date.now(),
  });
}

function emptyCounts() {
  return {
    created: 0,
    linked: 0,
    alreadyImported: 0,
    skipped: 0,
    unresolved: 0,
    failed: 0,
  };
}

async function refreshImportCounts(
  ctx: MutationCtx,
  importId: Id<"projectImports">,
) {
  const rows = await ctx.db
    .query("projectImportRows")
    .withIndex("by_import", (q) => q.eq("importId", importId))
    .take(1000);
  const counts = emptyCounts();
  for (const row of rows) {
    if (row.outcome === "created") counts.created += 1;
    else if (row.outcome === "linked") counts.linked += 1;
    else if (row.outcome === "already_imported") counts.alreadyImported += 1;
    else if (row.outcome === "skipped") counts.skipped += 1;
    else if (row.outcome === "unresolved") counts.unresolved += 1;
    else counts.failed += 1;
  }
  const status: "complete" | "needs_attention" =
    counts.unresolved || counts.failed ? "needs_attention" : "complete";
  await ctx.db.patch(importId, { counts, status });
  return { counts, status };
}

export const commit = mutation({
  args: {
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    csv: v.string(),
    fileName: v.string(),
    fileSize: v.number(),
    mapping: mappingValidator,
    resolutions: resolutionValidator,
    idempotencyKey: v.string(),
  },
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const idempotencyKey = args.idempotencyKey.trim();
    if (!idempotencyKey || idempotencyKey.length > 100)
      throw new Error("INVALID_IDEMPOTENCY_KEY");
    const replay = await ctx.db
      .query("projectImports")
      .withIndex("by_project_and_idempotency", (q) =>
        q.eq("projectId", args.projectId).eq("idempotencyKey", idempotencyKey),
      )
      .unique();
    if (replay)
      return {
        importId: replay._id,
        counts: replay.counts,
        status: replay.status,
        replayed: true,
      };
    const fileName = args.fileName.trim();
    if (!fileName || fileName.length > MAX_FILE_NAME)
      throw new Error("INVALID_FILE_NAME");

    const result = await classify(ctx, args.projectId, args.csv, args.mapping);
    if (result.fileErrors.length) throw new Error("IMPORT_VALIDATION_FAILED");
    const resolutions = new Map(
      args.resolutions.map((item) => [item.rowNumber, item]),
    );
    const scope = {
      firmId: args.firmId,
      projectId: args.projectId,
      actor: identity.subject,
    };
    const importId = await ctx.db.insert("projectImports", {
      firmId: args.firmId,
      projectId: args.projectId,
      fileName,
      fileSize: Math.max(0, Math.round(args.fileSize)),
      headers: result.headers,
      mapping: args.mapping.filter((item) => item.column),
      idempotencyKey,
      status: "complete",
      counts: emptyCounts(),
      importedBy: identity.subject,
      importedAt: Date.now(),
    });

    for (const row of result.rows) {
      const resolution = resolutions.get(row.rowNumber);
      const candidateIds = row.candidates.map((item) => item._id);
      const insertRow = (
        outcome: Doc<"projectImportRows">["outcome"],
        equipmentId?: Id<"projectEquipment">,
      ) =>
        ctx.db.insert("projectImportRows", {
          firmId: args.firmId,
          projectId: args.projectId,
          importId,
          rowNumber: row.rowNumber,
          sourceValues: row.sourceValues,
          fingerprint: row.fingerprint,
          ...(row.fields.sourceKey ? { sourceKey: row.fields.sourceKey } : {}),
          outcome,
          ...(equipmentId ? { equipmentId } : {}),
          candidateIds,
          errors: row.errors,
          ...(resolution && outcome !== "unresolved"
            ? { resolvedBy: identity.subject, resolvedAt: Date.now() }
            : {}),
        });

      if (row.kind === "invalid") {
        await insertRow("failed");
      } else if (row.kind === "already_imported" && row.equipment) {
        await insertRow("already_imported", row.equipment._id);
      } else if (row.kind === "match" && row.equipment) {
        const rowId = await insertRow("linked", row.equipment._id);
        await recordEvent(
          ctx,
          scope,
          row.equipment._id,
          "import_row_linked",
          rowId,
        );
      } else if (resolution?.action === "skip") {
        await insertRow("skipped");
      } else if (row.kind === "ambiguous" && resolution?.action === "link") {
        if (
          !resolution.equipmentId ||
          !candidateIds.includes(resolution.equipmentId)
        )
          throw new Error("INVALID_RESOLUTION");
        const rowId = await insertRow("linked", resolution.equipmentId);
        await recordEvent(
          ctx,
          scope,
          resolution.equipmentId,
          "import_row_linked",
          rowId,
        );
      } else if (
        row.kind === "new" ||
        (row.kind === "ambiguous" && resolution?.action === "create")
      ) {
        const equipmentId = await createFromFields(ctx, scope, row.fields);
        const rowId = await insertRow("created", equipmentId);
        await recordEvent(ctx, scope, equipmentId, "created", rowId);
      } else {
        await insertRow("unresolved");
      }
    }
    const { counts, status } = await refreshImportCounts(ctx, importId);
    return { importId, counts, status, replayed: false };
  },
});

function fieldsFromImport(
  importDoc: Doc<"projectImports">,
  sourceValues: string[],
) {
  const columns = new Map<ImportField, number>();
  for (const { field, column } of importDoc.mapping) {
    const index = importDoc.headers.indexOf(column);
    if (index >= 0 && (IMPORT_FIELDS as readonly string[]).includes(field))
      columns.set(field as ImportField, index);
  }
  return readRow(columns, sourceValues);
}

export const resolveRow = mutation({
  args: {
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    rowId: v.id("projectImportRows"),
    action: v.union(v.literal("create"), v.literal("link"), v.literal("skip")),
    equipmentId: v.optional(v.id("projectEquipment")),
  },
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const row = await ctx.db.get(args.rowId);
    if (!row || row.projectId !== args.projectId || row.firmId !== args.firmId)
      throw new Error("FORBIDDEN");
    if (row.outcome !== "unresolved") throw new Error("ROW_ALREADY_RESOLVED");
    const importDoc = await ctx.db.get(row.importId);
    if (!importDoc) throw new Error("FORBIDDEN");
    const scope = {
      firmId: args.firmId,
      projectId: args.projectId,
      actor: identity.subject,
    };
    const resolved = { resolvedBy: identity.subject, resolvedAt: Date.now() };
    if (args.action === "skip") {
      await ctx.db.patch(row._id, { outcome: "skipped", ...resolved });
    } else if (args.action === "link") {
      const target = args.equipmentId
        ? await ctx.db.get(args.equipmentId)
        : null;
      if (!target || target.projectId !== args.projectId)
        throw new Error("INVALID_RESOLUTION");
      await ctx.db.patch(row._id, {
        outcome: "linked",
        equipmentId: target._id,
        ...resolved,
      });
      await recordEvent(ctx, scope, target._id, "import_row_linked", row._id);
    } else {
      const equipmentId = await createFromFields(
        ctx,
        scope,
        fieldsFromImport(importDoc, row.sourceValues),
      );
      await ctx.db.patch(row._id, {
        outcome: "created",
        equipmentId,
        ...resolved,
      });
      await recordEvent(ctx, scope, equipmentId, "created", row._id);
    }
    return refreshImportCounts(ctx, importDoc._id);
  },
});

export const listImports = query({
  args: { firmId: v.id("firms"), projectId: v.id("projects") },
  handler: async (ctx, { firmId, projectId }) => {
    await requireProjectAccess(ctx, firmId, projectId, "view");
    return ctx.db
      .query("projectImports")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .order("desc")
      .take(50);
  },
});

export const getImport = query({
  args: {
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    importId: v.id("projectImports"),
  },
  handler: async (ctx, { firmId, projectId, importId }) => {
    await requireProjectAccess(ctx, firmId, projectId, "view");
    const importDoc = await ctx.db.get(importId);
    if (!importDoc || importDoc.projectId !== projectId)
      throw new Error("FORBIDDEN");
    const rows = await ctx.db
      .query("projectImportRows")
      .withIndex("by_import", (q) => q.eq("importId", importId))
      .take(1000);
    const labels = new Map<string, ReturnType<typeof candidateSummary>>();
    for (const id of new Set(
      rows.flatMap((row) => [
        ...row.candidateIds,
        ...(row.equipmentId ? [row.equipmentId] : []),
      ]),
    )) {
      const record = await ctx.db.get(id);
      if (record && record.projectId === projectId)
        labels.set(id, candidateSummary(record));
    }
    return {
      ...importDoc,
      rows: rows
        .sort((a, b) => a.rowNumber - b.rowNumber)
        .map((row) => ({
          _id: row._id,
          rowNumber: row.rowNumber,
          sourceValues: row.sourceValues,
          sourceKey: row.sourceKey,
          outcome: row.outcome,
          errors: row.errors,
          equipment: row.equipmentId ? labels.get(row.equipmentId) : undefined,
          candidates: row.candidateIds.flatMap((id) => {
            const label = labels.get(id);
            return label ? [label] : [];
          }),
          resolvedBy: row.resolvedBy,
          resolvedAt: row.resolvedAt,
        })),
    };
  },
});

export const equipmentLineage = query({
  args: {
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    equipmentId: v.id("projectEquipment"),
  },
  handler: async (ctx, { firmId, projectId, equipmentId }) => {
    await requireProjectAccess(ctx, firmId, projectId, "view");
    const record = await ctx.db.get(equipmentId);
    if (!record || record.projectId !== projectId) throw new Error("FORBIDDEN");
    const rows = await ctx.db
      .query("projectImportRows")
      .withIndex("by_equipment", (q) => q.eq("equipmentId", equipmentId))
      .take(50);
    const importRows = [];
    for (const row of rows) {
      const importDoc = await ctx.db.get(row.importId);
      if (!importDoc) continue;
      importRows.push({
        rowId: row._id,
        importId: importDoc._id,
        fileName: importDoc.fileName,
        importedBy: importDoc.importedBy,
        importedAt: importDoc.importedAt,
        rowNumber: row.rowNumber,
        outcome: row.outcome,
        headers: importDoc.headers,
        sourceValues: row.sourceValues,
      });
    }
    const links = await ctx.db
      .query("projectEquipmentVisitLinks")
      .withIndex("by_equipment", (q) => q.eq("equipmentId", equipmentId))
      .take(50);
    const visitRows = [];
    for (const link of links) {
      const [visit, visitRow] = await Promise.all([
        ctx.db.get(link.visitId),
        ctx.db.get(link.visitEquipmentId),
      ]);
      visitRows.push({
        linkId: link._id,
        visitId: link.visitId,
        visitTitle: visit?.title,
        visitEquipmentId: link.visitEquipmentId,
        sourceRowNumber: visitRow?.sourceRowNumber,
        equipmentTag: visitRow?.equipmentTag,
        description: visitRow?.description,
        rowAvailable: Boolean(visitRow),
        linkedBy: link.linkedBy,
        linkedAt: link.linkedAt,
      });
    }
    return { importRows, visitRows };
  },
});

// Legacy visit bridge: link a visit's imported equipment row to a project
// record. Visit rows, evidence, decisions and deliverable snapshots are never
// modified or merged; the link is a separate, human-chosen record.

export const listVisitEquipment = query({
  args: { firmId: v.id("firms"), projectId: v.id("projects") },
  handler: async (ctx, { firmId, projectId }) => {
    const { identity, membership } = await requireProjectAccess(
      ctx,
      firmId,
      projectId,
      "edit",
    );
    const visits = (
      await ctx.db
        .query("siteVisits")
        .withIndex("by_project", (q) => q.eq("projectId", projectId))
        .take(50)
    ).filter(
      (visit) =>
        visit.firmId === firmId &&
        (membership.role !== "engineer" ||
          visit.leadSubject === identity.subject),
    );
    const existing = await ctx.db
      .query("projectEquipment")
      .withIndex("by_project", (q) => q.eq("projectId", projectId))
      .take(MAX_EXISTING_EQUIPMENT);
    const byTag = new Map<string, Doc<"projectEquipment">[]>();
    for (const record of existing) {
      const tag = record.equipmentTag?.toLowerCase();
      if (tag) byTag.set(tag, [...(byTag.get(tag) ?? []), record]);
    }
    const result = [];
    for (const visit of visits) {
      const rows = await ctx.db
        .query("equipment")
        .withIndex("by_visit", (q) => q.eq("visitId", visit._id))
        .take(500);
      const items = [];
      for (const row of rows) {
        const link = await ctx.db
          .query("projectEquipmentVisitLinks")
          .withIndex("by_visit_equipment", (q) =>
            q.eq("visitEquipmentId", row._id),
          )
          .first();
        const linked = link ? await ctx.db.get(link.equipmentId) : null;
        items.push({
          visitEquipmentId: row._id,
          sourceRowNumber: row.sourceRowNumber,
          equipmentTag: row.equipmentTag,
          description: row.description,
          location: row.location,
          linked: linked ? candidateSummary(linked) : undefined,
          candidates: row.equipmentTag
            ? (byTag.get(row.equipmentTag.toLowerCase()) ?? [])
                .slice(0, 10)
                .map(candidateSummary)
            : [],
        });
      }
      result.push({ visitId: visit._id, title: visit.title, rows: items });
    }
    return result;
  },
});

export const linkVisitEquipment = mutation({
  args: {
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    visitEquipmentId: v.id("equipment"),
    equipmentId: v.id("projectEquipment"),
  },
  handler: async (ctx, args) => {
    const { identity, membership } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const visitRow = await ctx.db.get(args.visitEquipmentId);
    const visit = visitRow ? await ctx.db.get(visitRow.visitId) : null;
    if (
      !visitRow ||
      !visit ||
      visit.firmId !== args.firmId ||
      visit.projectId !== args.projectId ||
      (membership.role === "engineer" && visit.leadSubject !== identity.subject)
    )
      throw new Error("FORBIDDEN");
    const target = await ctx.db.get(args.equipmentId);
    if (!target || target.projectId !== args.projectId)
      throw new Error("FORBIDDEN");
    const existing = await ctx.db
      .query("projectEquipmentVisitLinks")
      .withIndex("by_visit_equipment", (q) =>
        q.eq("visitEquipmentId", visitRow._id),
      )
      .first();
    if (existing) {
      if (existing.equipmentId === target._id)
        return { linkId: existing._id, alreadyLinked: true };
      throw new Error("VISIT_EQUIPMENT_ALREADY_LINKED");
    }
    const now = Date.now();
    const linkId = await ctx.db.insert("projectEquipmentVisitLinks", {
      firmId: args.firmId,
      projectId: args.projectId,
      equipmentId: target._id,
      visitId: visit._id,
      visitEquipmentId: visitRow._id,
      linkedBy: identity.subject,
      linkedAt: now,
    });
    await ctx.db.insert("projectEquipmentEvents", {
      firmId: args.firmId,
      projectId: args.projectId,
      equipmentId: target._id,
      action: "visit_equipment_linked",
      visitEquipmentId: visitRow._id,
      actor: identity.subject,
      occurredAt: now,
    });
    return { linkId, alreadyLinked: false };
  },
});
