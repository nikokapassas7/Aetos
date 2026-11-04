import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireFirmRole } from "./access";
import { createProposal, equipmentIn, snapshot } from "./projectChanges";
import { MAX_LENGTHS } from "./projectRegister";

// Site reconciliation (INC-009). A visit records what was seen against the
// project record. A difference is a discrepancy with evidence; it reaches the
// record only as a change proposal that a named project reviewer decides.
// "Not observed" is only that: it never becomes "confirmed missing" here.

type Value = string | number | boolean;
type Identity = { subject: string; name?: string; email?: string };

const MAX_LISTED = 200;
const valueValidator = v.union(v.string(), v.number(), v.boolean());
const visitScope = { firmId: v.id("firms"), visitId: v.id("siteVisits") };

function labelOf(identity: Identity) {
  return identity.name || identity.email || "Site engineer";
}

function text(value: string | undefined, limit: number, required = false) {
  const result = value?.trim();
  if ((required && !result) || (result && result.length > limit))
    throw new Error("INVALID_DETAILS");
  return result || undefined;
}

// The visit's lead engineer, or a firm owner/administrator.
async function visitAccess(
  ctx: QueryCtx,
  firmId: Id<"firms">,
  visitId: Id<"siteVisits">,
) {
  const access = await requireFirmRole(ctx, firmId, [
    "owner",
    "admin",
    "engineer",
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

export const setTargets = mutation({
  args: { ...visitScope, equipmentIds: v.array(v.id("projectEquipment")) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity, visit } = await visitAccess(
      ctx,
      args.firmId,
      args.visitId,
    );
    const wanted = [...new Set(args.equipmentIds)];
    if (wanted.length > MAX_LISTED) throw new Error("RECORD_LIMIT_REACHED");
    for (const id of wanted)
      await equipmentIn(
        ctx,
        { firmId: args.firmId, projectId: visit.projectId },
        id,
      );
    const current = await ctx.db
      .query("visitTargets")
      .withIndex("by_visit", (q) => q.eq("visitId", args.visitId))
      .take(MAX_LISTED + 1);
    for (const row of current)
      if (!wanted.includes(row.projectEquipmentId))
        await ctx.db.delete(row._id);
    for (const id of wanted)
      if (!current.some((row) => row.projectEquipmentId === id))
        await ctx.db.insert("visitTargets", {
          firmId: args.firmId,
          projectId: visit.projectId,
          visitId: args.visitId,
          projectEquipmentId: id,
          addedBy: identity.subject,
          addedAt: Date.now(),
        });
    return null;
  },
});

async function currentProjectValue(
  ctx: QueryCtx,
  equipment: Doc<"projectEquipment">,
  kind: "specification" | "register",
  field: string,
) {
  const state = await snapshot(ctx, kind, equipment, field);
  return {
    value: state.currentValue,
    unit: "currentUnit" in state ? state.currentUnit : undefined,
  };
}

export const record = mutation({
  args: {
    ...visitScope,
    projectEquipmentId: v.optional(v.id("projectEquipment")),
    locationLabel: v.optional(v.string()),
    kind: v.union(v.literal("specification"), v.literal("register")),
    field: v.string(),
    observation: v.union(v.literal("observed"), v.literal("not_observed")),
    observedValue: v.optional(valueValidator),
    valueType: v.optional(
      v.union(v.literal("text"), v.literal("number"), v.literal("boolean")),
    ),
    unit: v.optional(v.string()),
    note: v.string(),
    evidenceIds: v.array(v.id("evidence")),
    idempotencyKey: v.string(),
  },
  returns: v.id("siteDiscrepancies"),
  handler: async (ctx, args) => {
    const { identity, visit } = await visitAccess(
      ctx,
      args.firmId,
      args.visitId,
    );
    const key = `${identity.subject}:${text(args.idempotencyKey, 120, true)}`;
    const replay = await ctx.db
      .query("siteDiscrepancies")
      .withIndex("by_visit_and_key", (q) =>
        q.eq("visitId", args.visitId).eq("idempotencyKey", key),
      )
      .first();
    if (replay) return replay._id;
    const field =
      args.kind === "register"
        ? text(args.field, 100, true)!
        : text(args.field, 100, true)!.toLowerCase();
    if (args.kind === "register" && !(field in MAX_LENGTHS))
      throw new Error("INVALID_FIELD");
    if (args.observation === "observed") {
      if (args.observedValue === undefined) throw new Error("VALUE_REQUIRED");
      if (!args.valueType) throw new Error("INVALID_VALUE_TYPE");
    } else if (args.observedValue !== undefined) {
      // A "not observed" note carries no value to propose.
      throw new Error("INVALID_VALUE_TYPE");
    }
    const note = text(args.note, 500, true)!;
    const locationLabel = text(args.locationLabel, 200);
    if (!args.projectEquipmentId && !locationLabel)
      throw new Error("LOCATION_OR_EQUIPMENT_REQUIRED");

    const evidenceNames: string[] = [];
    for (const id of new Set(args.evidenceIds)) {
      const evidence = await ctx.db.get(id);
      if (
        !evidence ||
        evidence.firmId !== args.firmId ||
        evidence.visitId !== args.visitId
      )
        throw new Error("EVIDENCE_NOT_FOUND");
      // Evidence still uploading cannot back an observation.
      if (evidence.status === "pending")
        throw new Error("EVIDENCE_NOT_UPLOADED");
      evidenceNames.push(evidence.sourceName);
    }

    let projectValue: { value?: Value; unit?: string } = {};
    if (args.projectEquipmentId) {
      const equipment = await equipmentIn(
        ctx,
        { firmId: args.firmId, projectId: visit.projectId },
        args.projectEquipmentId,
      );
      projectValue = await currentProjectValue(
        ctx,
        equipment,
        args.kind,
        field,
      );
    }
    return ctx.db.insert("siteDiscrepancies", {
      firmId: args.firmId,
      projectId: visit.projectId,
      visitId: args.visitId,
      projectEquipmentId: args.projectEquipmentId,
      locationLabel,
      kind: args.kind,
      field,
      observation: args.observation,
      observedValue: args.observedValue,
      valueType: args.valueType,
      unit: text(args.unit, 40),
      note,
      evidenceIds: [...new Set(args.evidenceIds)],
      snapshot: {
        visitTitle: visit.title,
        projectValue: projectValue.value,
        projectUnit: projectValue.unit,
        evidenceNames,
      },
      status: !args.projectEquipmentId
        ? "unresolved"
        : args.observation === "not_observed"
          ? "noted"
          : "open",
      idempotencyKey: key,
      recordedBy: identity.subject,
      recordedByLabel: labelOf(identity),
      recordedAt: Date.now(),
    });
  },
});

// Ties an observation recorded against an unknown location to a project
// record once the engineer knows which one it is.
export const resolveEquipment = mutation({
  args: {
    ...visitScope,
    discrepancyId: v.id("siteDiscrepancies"),
    projectEquipmentId: v.id("projectEquipment"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { visit } = await visitAccess(ctx, args.firmId, args.visitId);
    const item = await ctx.db.get(args.discrepancyId);
    if (!item || item.visitId !== args.visitId) throw new Error("FORBIDDEN");
    if (item.status !== "unresolved") throw new Error("NOT_UNRESOLVED");
    const equipment = await equipmentIn(
      ctx,
      { firmId: args.firmId, projectId: visit.projectId },
      args.projectEquipmentId,
    );
    const now = await currentProjectValue(
      ctx,
      equipment,
      item.kind,
      item.field,
    );
    await ctx.db.patch(item._id, {
      projectEquipmentId: equipment._id,
      status: item.observation === "not_observed" ? "noted" : "open",
      snapshot: {
        ...item.snapshot,
        projectValue: now.value,
        projectUnit: now.unit,
      },
    });
    return null;
  },
});

export const dismiss = mutation({
  args: {
    ...visitScope,
    discrepancyId: v.id("siteDiscrepancies"),
    reason: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await visitAccess(ctx, args.firmId, args.visitId);
    const item = await ctx.db.get(args.discrepancyId);
    if (!item || item.visitId !== args.visitId) throw new Error("FORBIDDEN");
    if (item.status === "proposed" || item.status === "dismissed")
      throw new Error("NOT_OPEN");
    await ctx.db.patch(item._id, {
      status: "dismissed",
      dismissedReason: text(args.reason, 500, true),
    });
    return null;
  },
});

// Sends an observed value to change review. The record is untouched until a
// named reviewer approves; the proposal cites the visit and its evidence.
export const propose = mutation({
  args: { ...visitScope, discrepancyId: v.id("siteDiscrepancies") },
  returns: v.id("projectChangeProposals"),
  handler: async (ctx, args) => {
    const { identity, visit } = await visitAccess(
      ctx,
      args.firmId,
      args.visitId,
    );
    const item = await ctx.db.get(args.discrepancyId);
    if (!item || item.visitId !== args.visitId) throw new Error("FORBIDDEN");
    if (item.proposalId) return item.proposalId;
    if (item.status !== "open") throw new Error("NOT_OPEN");
    if (
      !item.projectEquipmentId ||
      item.observedValue === undefined ||
      !item.valueType
    )
      throw new Error("NOT_PROPOSABLE");
    const scope = { firmId: args.firmId, projectId: visit.projectId };
    const equipment = await equipmentIn(ctx, scope, item.projectEquipmentId);
    const date = new Date(item.recordedAt).toISOString().slice(0, 10);
    const sourceId = await ctx.db.insert("projectSources", {
      firmId: args.firmId,
      projectId: visit.projectId,
      title: `Site visit: ${visit.title}`,
      revision: `Observation ${args.discrepancyId}`,
      sourceDate: date,
      citation: `Recorded by ${item.recordedByLabel}. Evidence: ${item.snapshot.evidenceNames.join(", ") || "none attached"}`,
      createdBy: identity.subject,
      createdAt: Date.now(),
    });
    const created = await createProposal(ctx, scope, identity, {
      equipment,
      kind: item.kind,
      field: item.field,
      value: item.observedValue,
      valueType: item.valueType,
      unit: item.unit,
      sourceId,
      discrepancyId: item._id,
      reason: `Observed on site (${visit.title}): ${item.note}`,
      idempotencyKey: `visit:${item._id}`,
    });
    await ctx.db.patch(item._id, {
      status: "proposed",
      proposalId: created.id,
    });
    return created.id;
  },
});

export const forVisit = query({
  args: visitScope,
  handler: async (ctx, args) => {
    const { visit } = await visitAccess(ctx, args.firmId, args.visitId);
    const label = (equipment: Doc<"projectEquipment"> | null) =>
      equipment
        ? equipment.equipmentTag ||
          equipment.equipmentType ||
          equipment.description ||
          "Equipment"
        : undefined;
    const projectEquipment = await ctx.db
      .query("projectEquipment")
      .withIndex("by_project", (q) => q.eq("projectId", visit.projectId))
      .take(MAX_LISTED);
    const targets = await ctx.db
      .query("visitTargets")
      .withIndex("by_visit", (q) => q.eq("visitId", args.visitId))
      .take(MAX_LISTED);
    const rows = await ctx.db
      .query("siteDiscrepancies")
      .withIndex("by_visit", (q) => q.eq("visitId", args.visitId))
      .order("desc")
      .take(MAX_LISTED);
    const discrepancies = [];
    for (const item of rows) {
      const equipment = item.projectEquipmentId
        ? await ctx.db.get(item.projectEquipmentId)
        : null;
      const proposal = item.proposalId
        ? await ctx.db.get(item.proposalId)
        : null;
      const now =
        equipment && item.status !== "dismissed"
          ? await currentProjectValue(ctx, equipment, item.kind, item.field)
          : undefined;
      discrepancies.push({
        ...item,
        equipmentLabel: label(equipment),
        proposalStatus: proposal?.status,
        // The record may have moved since the observation was written down.
        projectValueNow: now?.value,
        projectMoved:
          now !== undefined &&
          (now.value !== item.snapshot.projectValue ||
            now.unit !== item.snapshot.projectUnit),
      });
    }
    return {
      visitTitle: visit.title,
      projectId: visit.projectId,
      equipment: projectEquipment.map((item) => ({
        _id: item._id,
        label: label(item) ?? "Equipment",
        room: item.room,
        system: item.system,
      })),
      targets: targets.map((row) => row.projectEquipmentId),
      discrepancies,
      notice:
        "Not observed means it wasn’t seen on this visit. It is not a finding that the equipment is missing; only an engineer’s confirmation does that.",
    };
  },
});
