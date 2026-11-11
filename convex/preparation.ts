import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireFirmRole } from "./access";
import { parseCsv } from "./csv";
import { cleanTypes } from "./projectMilestones";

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
    // Named reviewers can open a project (requireProjectAccess), so list it.
    for (const row of await ctx.db
      .query("projectReviewers")
      .withIndex("by_firm_and_subject", (q) =>
        q.eq("firmId", firmId).eq("subject", identity.subject),
      )
      .take(200))
      if (row.active) owned.add(row.projectId);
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
  args: {
    firmId: v.id("firms"),
    name: v.string(),
    siteName: v.string(),
    number: v.optional(v.string()),
    description: v.optional(v.string()),
    customMilestoneTypes: v.optional(v.array(v.string())),
  },
  handler: async (
    ctx,
    { firmId, name, siteName, number, description, customMilestoneTypes },
  ) => {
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
    const cleanNumber = number?.trim() || undefined;
    const cleanDescription = description?.trim() || undefined;
    if (
      (cleanNumber && cleanNumber.length > 40) ||
      (cleanDescription && cleanDescription.length > 500)
    )
      throw new Error("INVALID_PROJECT_DETAILS");
    const types = cleanTypes(customMilestoneTypes);
    return {
      projectId: await ctx.db.insert("projects", {
        firmId,
        name: cleanName,
        siteName: cleanSite,
        number: cleanNumber,
        description: cleanDescription,
        customMilestoneTypes: types.length ? types : undefined,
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
    // Re-importing replaces the visit's rows, which would orphan any link a
    // project record holds to them (BUG-002), so it is refused once linked.
    const linked = await ctx.db
      .query("projectEquipmentVisitLinks")
      .withIndex("by_visit", (q) => q.eq("visitId", args.visitId))
      .first();
    if (linked) throw new Error("VISIT_ROWS_LINKED");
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
