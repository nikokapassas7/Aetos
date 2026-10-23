import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireFirmRole } from "./access";

const MAX_CSV_LENGTH = 1_000_000;
const MAX_CSV_ROWS = 500;

type ParsedCsv = { headers: string[]; rows: string[][]; errors: string[] };

function parseCsv(csv: string): ParsedCsv {
  const errors: string[] = [];
  if (csv.length > MAX_CSV_LENGTH)
    return {
      headers: [],
      rows: [],
      errors: ["File must be smaller than 1 MB."],
    };
  const records: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < csv.length; i += 1) {
    const char = csv[i];
    if (quoted) {
      if (char === '"' && csv[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') {
      if (cell.length > 0)
        errors.push(`Unexpected quote near character ${i + 1}.`);
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && csv[i + 1] === "\n") i += 1;
      row.push(cell);
      cell = "";
      if (row.some((value) => value.trim() !== "")) records.push(row);
      row = [];
    } else cell += char;
  }
  if (quoted) errors.push("A quoted value is not closed.");
  row.push(cell);
  if (row.some((value) => value.trim() !== "")) records.push(row);
  const headers = (records.shift() ?? []).map((header) => header.trim());
  if (headers.length === 0 || headers.every((header) => !header))
    errors.push("Add a header row and at least one equipment row.");
  if (headers.some((header) => !header))
    errors.push("Every column needs a heading.");
  if (
    new Set(headers.map((header) => header.toLowerCase())).size !==
    headers.length
  )
    errors.push("Column headings must be unique.");
  if (records.length === 0) errors.push("Add at least one equipment row.");
  if (records.length > MAX_CSV_ROWS)
    errors.push(
      `Import no more than ${MAX_CSV_ROWS} equipment rows at a time.`,
    );
  records.forEach((values, index) => {
    if (values.length !== headers.length)
      errors.push(
        `Row ${index + 2} has ${values.length} values but ${headers.length} columns.`,
      );
  });
  return { headers, rows: records, errors };
}

function validateImport(
  csv: string,
  tagColumn?: string,
  descriptionColumn?: string,
  locationColumn?: string,
) {
  const parsed = parseCsv(csv);
  const tagIndex = tagColumn ? parsed.headers.indexOf(tagColumn) : -1;
  const descriptionIndex = descriptionColumn
    ? parsed.headers.indexOf(descriptionColumn)
    : -1;
  const locationIndex = locationColumn
    ? parsed.headers.indexOf(locationColumn)
    : -1;
  if (tagColumn && tagIndex < 0)
    parsed.errors.push(
      "Choose an equipment tag column that exists in the file.",
    );
  if (descriptionColumn && descriptionIndex < 0)
    parsed.errors.push("Choose a description column that exists in the file.");
  if (locationColumn && locationIndex < 0)
    parsed.errors.push("Choose a location column that exists in the file.");
  if (tagIndex < 0 && descriptionIndex < 0)
    parsed.errors.push(
      "Map an equipment tag or description column to identify each item.",
    );
  const seen = new Set<string>();
  parsed.rows.forEach((values, index) => {
    const tag = tagIndex < 0 ? "" : (values[tagIndex] ?? "").trim();
    const description =
      descriptionIndex < 0 ? "" : (values[descriptionIndex] ?? "").trim();
    const location =
      locationIndex < 0 ? "" : (values[locationIndex] ?? "").trim();
    if (!tag && !description)
      parsed.errors.push(`Row ${index + 2} needs a tag or description.`);
    const key = tag
      ? `tag:${tag.toLowerCase()}@${location.toLowerCase()}`
      : `description:${description.toLowerCase()}@${location.toLowerCase()}`;
    if (tag || description) {
      if (seen.has(key))
        parsed.errors.push(
          `Row ${index + 2} duplicates an earlier equipment item.`,
        );
      seen.add(key);
    }
  });
  return { ...parsed, tagIndex, descriptionIndex };
}

async function requireVisitAccess(
  ctx: QueryCtx,
  firmId: Id<"firms">,
  visitId: Id<"siteVisits">,
) {
  const access = await requireFirmRole(ctx, firmId, [
    "engineer",
    "admin",
    "owner",
  ]);
  const visit = await ctx.db.get(visitId);
  if (
    !visit ||
    visit.firmId !== firmId ||
    (access.membership.role === "engineer" &&
      visit.leadSubject !== access.identity.subject)
  )
    throw new Error("FORBIDDEN");
  return { ...access, visit };
}

export const listProjects = query({
  args: { firmId: v.id("firms") },
  handler: async (ctx, { firmId }) => {
    const { identity, membership } = await requireFirmRole(ctx, firmId, [
      "engineer",
      "admin",
      "owner",
    ]);
    const visits = await ctx.db
      .query("siteVisits")
      .withIndex("by_firm", (q) => q.eq("firmId", firmId))
      .collect();
    const owned = new Set(
      visits
        .filter((visit) => visit.leadSubject === identity.subject)
        .map((visit) => visit.projectId),
    );
    return (
      await ctx.db
        .query("projects")
        .withIndex("by_firm", (q) => q.eq("firmId", firmId))
        .collect()
    )
      .filter(
        (project) =>
          membership.role !== "engineer" ||
          owned.has(project._id) ||
          project.createdBy === identity.subject,
      )
      .map((project) => ({
        ...project,
        visits: visits.filter(
          (visit) =>
            visit.projectId === project._id &&
            (membership.role !== "engineer" ||
              visit.leadSubject === identity.subject),
        ),
      }));
  },
});

export const createProject = mutation({
  args: { firmId: v.id("firms"), name: v.string(), siteName: v.string() },
  handler: async (ctx, { firmId, name, siteName }) => {
    const { identity } = await requireFirmRole(ctx, firmId, [
      "engineer",
      "admin",
      "owner",
    ]);
    const cleanName = name.trim();
    const cleanSite = siteName.trim();
    if (
      !cleanName ||
      cleanName.length > 120 ||
      !cleanSite ||
      cleanSite.length > 160
    )
      throw new Error("INVALID_PROJECT_DETAILS");
    return {
      projectId: await ctx.db.insert("projects", {
        firmId,
        name: cleanName,
        siteName: cleanSite,
        createdBy: identity.subject,
        createdAt: Date.now(),
      }),
    };
  },
});

export const createProjectWithVisit = mutation({
  args: {
    firmId: v.id("firms"),
    name: v.string(),
    siteName: v.string(),
    title: v.string(),
  },
  handler: async (ctx, { firmId, name, siteName, title }) => {
    const { identity } = await requireFirmRole(ctx, firmId, [
      "engineer",
      "admin",
      "owner",
    ]);
    const cleanName = name.trim();
    const cleanSite = siteName.trim();
    const cleanTitle = title.trim();
    if (
      !cleanName ||
      cleanName.length > 120 ||
      !cleanSite ||
      cleanSite.length > 160
    ) {
      throw new Error("INVALID_PROJECT_DETAILS");
    }
    if (!cleanTitle || cleanTitle.length > 120) {
      throw new Error("INVALID_VISIT_TITLE");
    }
    const createdAt = Date.now();
    const projectId = await ctx.db.insert("projects", {
      firmId,
      name: cleanName,
      siteName: cleanSite,
      createdBy: identity.subject,
      createdAt,
    });
    const visitId = await ctx.db.insert("siteVisits", {
      firmId,
      projectId,
      title: cleanTitle,
      leadSubject: identity.subject,
      equipmentListState: "awaiting_import",
      createdAt,
    });
    return { projectId, visitId };
  },
});

export const createVisit = mutation({
  args: {
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    title: v.string(),
  },
  handler: async (ctx, { firmId, projectId, title }) => {
    const { identity } = await requireFirmRole(ctx, firmId, [
      "engineer",
      "admin",
      "owner",
    ]);
    const project = await ctx.db.get(projectId);
    if (!project || project.firmId !== firmId)
      throw new Error("PROJECT_NOT_FOUND");
    const cleanTitle = title.trim();
    if (!cleanTitle || cleanTitle.length > 120)
      throw new Error("INVALID_VISIT_TITLE");
    return {
      visitId: await ctx.db.insert("siteVisits", {
        firmId,
        projectId,
        title: cleanTitle,
        leadSubject: identity.subject,
        equipmentListState: "awaiting_import",
        createdAt: Date.now(),
      }),
    };
  },
});

export const getVisit = query({
  args: { firmId: v.id("firms"), visitId: v.id("siteVisits") },
  handler: async (ctx, { firmId, visitId }) => {
    const { visit } = await requireVisitAccess(ctx, firmId, visitId);
    const [project, equipment] = await Promise.all([
      ctx.db.get(visit.projectId),
      ctx.db
        .query("equipment")
        .withIndex("by_visit", (q) => q.eq("visitId", visitId))
        .collect(),
    ]);
    return { ...visit, project, equipment };
  },
});

export const previewEquipmentCsv = query({
  args: {
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    csv: v.string(),
    tagColumn: v.optional(v.string()),
    descriptionColumn: v.optional(v.string()),
    locationColumn: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { visit } = await requireVisitAccess(ctx, args.firmId, args.visitId);
    const result = validateImport(
      args.csv,
      args.tagColumn,
      args.descriptionColumn,
      args.locationColumn,
    );
    const locationIndex = args.locationColumn
      ? result.headers.indexOf(args.locationColumn)
      : -1;
    if (args.locationColumn && locationIndex < 0)
      result.errors.push("Choose a location column that exists in the file.");
    return {
      valid: result.errors.length === 0,
      headers: result.headers,
      rowCount: result.rows.length,
      errors: result.errors,
      rows: result.rows.slice(0, 25).map((values, index) => ({
        sourceRowNumber: index + 2,
        tag: result.tagIndex < 0 ? "" : (values[result.tagIndex] ?? ""),
        description:
          result.descriptionIndex < 0
            ? ""
            : (values[result.descriptionIndex] ?? ""),
        location: locationIndex < 0 ? "" : (values[locationIndex] ?? ""),
      })),
      existingCount: await ctx.db
        .query("equipment")
        .withIndex("by_visit", (q) => q.eq("visitId", visit._id))
        .collect()
        .then((items) => items.length),
    };
  },
});

export const importEquipmentCsv = mutation({
  args: {
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    csv: v.string(),
    tagColumn: v.optional(v.string()),
    descriptionColumn: v.optional(v.string()),
    locationColumn: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { visit } = await requireVisitAccess(ctx, args.firmId, args.visitId);
    const result = validateImport(
      args.csv,
      args.tagColumn,
      args.descriptionColumn,
      args.locationColumn,
    );
    const locationIndex = args.locationColumn
      ? result.headers.indexOf(args.locationColumn)
      : -1;
    if (args.locationColumn && locationIndex < 0)
      result.errors.push("Choose a location column that exists in the file.");
    if (result.errors.length) throw new Error("CSV_VALIDATION_FAILED");
    const existing = await ctx.db
      .query("equipment")
      .withIndex("by_visit", (q) => q.eq("visitId", args.visitId))
      .collect();
    for (const item of existing) await ctx.db.delete(item._id);
    for (const [index, sourceValues] of result.rows.entries()) {
      const equipmentTag =
        result.tagIndex < 0 ? "" : (sourceValues[result.tagIndex] ?? "").trim();
      const description =
        result.descriptionIndex < 0
          ? ""
          : (sourceValues[result.descriptionIndex] ?? "").trim();
      const location =
        locationIndex < 0 ? "" : (sourceValues[locationIndex] ?? "").trim();
      await ctx.db.insert("equipment", {
        firmId: args.firmId,
        visitId: args.visitId,
        sourceRowNumber: index + 2,
        sourceHeaders: result.headers,
        sourceValues,
        ...(equipmentTag ? { equipmentTag } : {}),
        ...(description ? { description } : {}),
        ...(location ? { location } : {}),
        createdAt: Date.now(),
      });
    }
    await ctx.db.patch(visit._id, { equipmentListState: "imported" });
    return { importedCount: result.rows.length };
  },
});
