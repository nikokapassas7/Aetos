import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation, mutation, query } from "./_generated/server";
import { requireFirmRole } from "./access";

const fieldValidator = v.union(
  v.literal("equipmentTag"),
  v.literal("description"),
  v.literal("location"),
);
const actionValidator = v.union(
  v.literal("accept"),
  v.literal("change"),
  v.literal("reject"),
);
const observationValidator = v.union(
  v.literal("observed"),
  v.literal("not_observed"),
  v.literal("confirmed_missing"),
);
const explicitObservationValidator = v.union(
  v.literal("not_observed"),
  v.literal("confirmed_missing"),
);

async function requireLeadVisit(
  ctx: Parameters<typeof requireFirmRole>[0],
  firmId: Id<"firms">,
  visitId: Id<"siteVisits">,
) {
  const { identity, membership } = await requireFirmRole(ctx, firmId, [
    "engineer",
  ]);
  const visit = await ctx.db.get(visitId);
  if (
    !visit ||
    visit.firmId !== firmId ||
    visit.leadSubject !== identity.subject ||
    membership.subject !== visit.leadSubject
  )
    throw new Error("FORBIDDEN");
  return { identity, visit };
}

async function requireSuggestionReadAccess(
  ctx: Parameters<typeof requireFirmRole>[0],
  firmId: Id<"firms">,
  visitId: Id<"siteVisits">,
) {
  const { identity, membership } = await requireFirmRole(ctx, firmId, [
    "owner",
    "admin",
    "engineer",
  ]);
  const visit = await ctx.db.get(visitId);
  if (
    !visit ||
    visit.firmId !== firmId ||
    (membership.role === "engineer" && visit.leadSubject !== identity.subject)
  )
    throw new Error("FORBIDDEN");
  return { identity, membership, visit };
}

async function requireSourceEvidence(
  ctx: Parameters<typeof requireFirmRole>[0],
  firmId: Id<"firms">,
  visitId: Id<"siteVisits">,
  sourceEvidenceIds: Id<"evidence">[],
) {
  if (
    !sourceEvidenceIds.length ||
    new Set(sourceEvidenceIds).size !== sourceEvidenceIds.length
  )
    throw new Error("SOURCE_EVIDENCE_REQUIRED");
  for (const evidenceId of sourceEvidenceIds) {
    const evidence = await ctx.db.get(evidenceId);
    if (
      !evidence ||
      evidence.firmId !== firmId ||
      evidence.visitId !== visitId ||
      evidence.status === "pending" ||
      !evidence.storageId
    )
      throw new Error("SOURCE_EVIDENCE_NOT_FOUND");
  }
}

export const createSyntheticOrProcessed = internalMutation({
  args: {
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    equipmentId: v.id("equipment"),
    sourceEvidenceIds: v.array(v.id("evidence")),
    field: fieldValidator,
    proposedValue: v.string(),
    idempotencyKey: v.string(),
  },
  returns: v.id("suggestions"),
  handler: async (ctx, args) => {
    if (!args.idempotencyKey || args.idempotencyKey.length > 100)
      throw new Error("INVALID_IDEMPOTENCY_KEY");
    const proposedValue = args.proposedValue.trim();
    if (!proposedValue || proposedValue.length > 500)
      throw new Error("INVALID_PROPOSED_VALUE");
    const visit = await ctx.db.get(args.visitId);
    if (!visit || visit.firmId !== args.firmId)
      throw new Error("VISIT_NOT_FOUND");
    const equipment = await ctx.db.get(args.equipmentId);
    if (
      !equipment ||
      equipment.firmId !== args.firmId ||
      equipment.visitId !== args.visitId
    )
      throw new Error("EQUIPMENT_NOT_FOUND");
    await requireSourceEvidence(
      ctx,
      args.firmId,
      args.visitId,
      args.sourceEvidenceIds,
    );
    const existing = await ctx.db
      .query("suggestions")
      .withIndex("by_visit_and_idempotency", (q) =>
        q.eq("visitId", args.visitId).eq("idempotencyKey", args.idempotencyKey),
      )
      .unique();
    if (existing) {
      if (
        existing.equipmentId !== args.equipmentId ||
        existing.field !== args.field ||
        existing.proposedValue !== proposedValue ||
        JSON.stringify(existing.sourceEvidenceIds) !==
          JSON.stringify(args.sourceEvidenceIds)
      )
        throw new Error("IDEMPOTENCY_KEY_REUSED");
      return existing._id;
    }
    const previousValue = equipment[args.field];
    return await ctx.db.insert("suggestions", {
      firmId: args.firmId,
      visitId: args.visitId,
      equipmentId: args.equipmentId,
      field: args.field,
      ...(previousValue ? { previousValue } : {}),
      proposedValue,
      sourceEvidenceIds: args.sourceEvidenceIds,
      status: "unconfirmed",
      revision: 0,
      idempotencyKey: args.idempotencyKey,
      createdAt: Date.now(),
    });
  },
});

export const listForVisit = query({
  args: { firmId: v.id("firms"), visitId: v.id("siteVisits") },
  returns: v.array(
    v.object({
      suggestionId: v.id("suggestions"),
      equipmentId: v.id("equipment"),
      field: fieldValidator,
      previousValue: v.optional(v.string()),
      proposedValue: v.string(),
      sourceEvidenceIds: v.array(v.id("evidence")),
      status: v.union(
        v.literal("unconfirmed"),
        v.literal("accepted"),
        v.literal("changed"),
        v.literal("rejected"),
      ),
      revision: v.number(),
      createdAt: v.number(),
      decisions: v.array(
        v.object({
          action: v.union(
            v.literal("accept"),
            v.literal("change"),
            v.literal("reject"),
          ),
          resultingValue: v.optional(v.string()),
          actor: v.string(),
          decidedAt: v.number(),
          revision: v.number(),
          sourceEvidenceIds: v.array(v.id("evidence")),
        }),
      ),
    }),
  ),
  handler: async (ctx, { firmId, visitId }) => {
    await requireSuggestionReadAccess(ctx, firmId, visitId);
    const suggestions = await ctx.db
      .query("suggestions")
      .withIndex("by_visit", (q) => q.eq("visitId", visitId))
      .order("desc")
      .take(100);
    const result = [];
    for (const suggestion of suggestions) {
      if (suggestion.firmId !== firmId) continue;
      const decisions = await ctx.db
        .query("engineerDecisions")
        .withIndex("by_suggestion", (q) => q.eq("suggestionId", suggestion._id))
        .order("asc")
        .take(100);
      result.push({
        suggestionId: suggestion._id,
        equipmentId: suggestion.equipmentId,
        field: suggestion.field,
        ...(suggestion.previousValue
          ? { previousValue: suggestion.previousValue }
          : {}),
        proposedValue: suggestion.proposedValue,
        sourceEvidenceIds: suggestion.sourceEvidenceIds,
        status: suggestion.status,
        revision: suggestion.revision,
        createdAt: suggestion.createdAt,
        decisions: decisions
          .filter(
            (decision) =>
              decision.action === "accept" ||
              decision.action === "change" ||
              decision.action === "reject",
          )
          .map((decision) => ({
            action: decision.action as "accept" | "change" | "reject",
            ...(decision.resultingValue
              ? { resultingValue: decision.resultingValue }
              : {}),
            actor: decision.actor,
            decidedAt: decision.decidedAt,
            revision: decision.revision,
            sourceEvidenceIds: decision.sourceEvidenceIds,
          })),
      });
    }
    return result;
  },
});

export const getFieldStates = query({
  args: { firmId: v.id("firms"), visitId: v.id("siteVisits") },
  returns: v.array(
    v.object({
      equipmentId: v.id("equipment"),
      field: fieldValidator,
      state: observationValidator,
      value: v.optional(v.string()),
      sourceEvidenceIds: v.array(v.id("evidence")),
      actor: v.string(),
      updatedAt: v.number(),
      revision: v.number(),
    }),
  ),
  handler: async (ctx, { firmId, visitId }) => {
    await requireSuggestionReadAccess(ctx, firmId, visitId);
    const states = await ctx.db
      .query("equipmentFieldStates")
      .withIndex("by_visit", (q) => q.eq("visitId", visitId))
      .order("desc")
      .take(200);
    return states
      .filter((state) => state.firmId === firmId)
      .map((state) => ({
        equipmentId: state.equipmentId,
        field: state.field,
        state: state.state,
        ...(state.value ? { value: state.value } : {}),
        sourceEvidenceIds: state.sourceEvidenceIds,
        actor: state.actor,
        updatedAt: state.updatedAt,
        revision: state.revision,
      }));
  },
});

export const getFieldDecisionHistory = query({
  args: { firmId: v.id("firms"), visitId: v.id("siteVisits") },
  returns: v.array(
    v.object({
      equipmentId: v.id("equipment"),
      field: fieldValidator,
      action: v.union(
        v.literal("accept"),
        v.literal("change"),
        v.literal("reject"),
        v.literal("not_observed"),
        v.literal("confirm_missing"),
      ),
      resultingValue: v.optional(v.string()),
      actor: v.string(),
      decidedAt: v.number(),
      revision: v.number(),
      sourceEvidenceIds: v.array(v.id("evidence")),
    }),
  ),
  handler: async (ctx, { firmId, visitId }) => {
    await requireSuggestionReadAccess(ctx, firmId, visitId);
    const decisions = await ctx.db
      .query("engineerDecisions")
      .withIndex("by_visit", (q) => q.eq("visitId", visitId))
      .order("desc")
      .take(200);
    return decisions
      .filter((decision) => decision.firmId === firmId)
      .map((decision) => ({
        equipmentId: decision.equipmentId,
        field: decision.field,
        action: decision.action,
        ...(decision.resultingValue
          ? { resultingValue: decision.resultingValue }
          : {}),
        actor: decision.actor,
        decidedAt: decision.decidedAt,
        revision: decision.revision,
        sourceEvidenceIds: decision.sourceEvidenceIds,
      }));
  },
});

export const decide = mutation({
  args: {
    firmId: v.id("firms"),
    suggestionId: v.id("suggestions"),
    expectedRevision: v.number(),
    expectedFieldRevision: v.number(),
    idempotencyKey: v.string(),
    action: actionValidator,
    resultingValue: v.optional(v.string()),
  },
  returns: v.object({ revision: v.number(), fieldRevision: v.number() }),
  handler: async (ctx, args) => {
    const suggestion = await ctx.db.get(args.suggestionId);
    if (!suggestion || suggestion.firmId !== args.firmId)
      throw new Error("SUGGESTION_NOT_FOUND");
    const { identity } = await requireLeadVisit(
      ctx,
      args.firmId,
      suggestion.visitId,
    );
    const existingDecision = await ctx.db
      .query("engineerDecisions")
      .withIndex("by_firm_and_idempotency", (q) =>
        q.eq("firmId", args.firmId).eq("idempotencyKey", args.idempotencyKey),
      )
      .unique();
    const normalizedValue = args.resultingValue?.trim();
    const expectedResult =
      args.action === "accept"
        ? suggestion.proposedValue
        : args.action === "change"
          ? normalizedValue
          : undefined;
    if (existingDecision) {
      if (
        existingDecision.suggestionId !== args.suggestionId ||
        existingDecision.action !== args.action ||
        existingDecision.resultingValue !== expectedResult ||
        existingDecision.revision !== args.expectedRevision + 1 ||
        args.expectedFieldRevision !==
          (args.action === "reject"
            ? existingDecision.fieldRevision
            : existingDecision.fieldRevision - 1)
      )
        throw new Error("IDEMPOTENCY_KEY_REUSED");
      return {
        revision: existingDecision.revision,
        fieldRevision: existingDecision.fieldRevision,
      };
    }
    if (!args.idempotencyKey || args.idempotencyKey.length > 100)
      throw new Error("INVALID_IDEMPOTENCY_KEY");
    if (
      args.action === "change" &&
      (!normalizedValue || normalizedValue.length > 500)
    )
      throw new Error("INVALID_DECISION_VALUE");
    if (args.action !== "change" && args.resultingValue !== undefined)
      throw new Error("UNEXPECTED_DECISION_VALUE");
    if (suggestion.revision !== args.expectedRevision)
      throw new Error("CONFLICT");
    const fieldState = await ctx.db
      .query("equipmentFieldStates")
      .withIndex("by_equipment_and_field", (q) =>
        q
          .eq("equipmentId", suggestion.equipmentId)
          .eq("field", suggestion.field),
      )
      .unique();
    const currentFieldRevision = fieldState?.revision ?? 0;
    if (currentFieldRevision !== args.expectedFieldRevision)
      throw new Error("CONFLICT");
    const nextRevision = suggestion.revision + 1;
    const nextFieldRevision =
      currentFieldRevision + (args.action === "reject" ? 0 : 1);
    const decidedAt = Date.now();
    const resultingValue =
      args.action === "accept"
        ? suggestion.proposedValue
        : args.action === "change"
          ? normalizedValue!
          : undefined;
    await ctx.db.insert("engineerDecisions", {
      firmId: args.firmId,
      visitId: suggestion.visitId,
      suggestionId: suggestion._id,
      equipmentId: suggestion.equipmentId,
      field: suggestion.field,
      action: args.action,
      ...(resultingValue ? { resultingValue } : {}),
      revision: nextRevision,
      fieldRevision: nextFieldRevision,
      actor: identity.subject,
      decidedAt,
      sourceEvidenceIds: suggestion.sourceEvidenceIds,
      idempotencyKey: args.idempotencyKey,
    });
    await ctx.db.patch(suggestion._id, {
      status:
        args.action === "accept"
          ? "accepted"
          : args.action === "change"
            ? "changed"
            : "rejected",
      revision: nextRevision,
    });
    if (resultingValue) {
      const nextState = {
        firmId: args.firmId,
        visitId: suggestion.visitId,
        equipmentId: suggestion.equipmentId,
        field: suggestion.field,
        state: "observed" as const,
        value: resultingValue,
        sourceEvidenceIds: suggestion.sourceEvidenceIds,
        actor: identity.subject,
        updatedAt: decidedAt,
        revision: nextFieldRevision,
      };
      if (fieldState) await ctx.db.patch(fieldState._id, nextState);
      else await ctx.db.insert("equipmentFieldStates", nextState);
    }
    return { revision: nextRevision, fieldRevision: nextFieldRevision };
  },
});

export const setObservationState = mutation({
  args: {
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    equipmentId: v.id("equipment"),
    field: fieldValidator,
    state: explicitObservationValidator,
    sourceEvidenceIds: v.optional(v.array(v.id("evidence"))),
    expectedRevision: v.number(),
    idempotencyKey: v.string(),
  },
  returns: v.object({ revision: v.number() }),
  handler: async (ctx, args) => {
    const { identity } = await requireLeadVisit(ctx, args.firmId, args.visitId);
    const equipment = await ctx.db.get(args.equipmentId);
    if (
      !equipment ||
      equipment.firmId !== args.firmId ||
      equipment.visitId !== args.visitId
    )
      throw new Error("EQUIPMENT_NOT_FOUND");
    const sourceEvidenceIds = args.sourceEvidenceIds ?? [];
    if (sourceEvidenceIds.length)
      await requireSourceEvidence(
        ctx,
        args.firmId,
        args.visitId,
        sourceEvidenceIds,
      );
    if (!args.idempotencyKey || args.idempotencyKey.length > 100)
      throw new Error("INVALID_IDEMPOTENCY_KEY");
    const decisionAction =
      args.state === "confirmed_missing"
        ? ("confirm_missing" as const)
        : ("not_observed" as const);
    const existingDecision = await ctx.db
      .query("engineerDecisions")
      .withIndex("by_firm_and_idempotency", (q) =>
        q.eq("firmId", args.firmId).eq("idempotencyKey", args.idempotencyKey),
      )
      .unique();
    if (existingDecision) {
      if (
        existingDecision.equipmentId !== args.equipmentId ||
        existingDecision.field !== args.field ||
        existingDecision.action !== decisionAction ||
        existingDecision.fieldRevision !== args.expectedRevision + 1 ||
        JSON.stringify(existingDecision.sourceEvidenceIds) !==
          JSON.stringify(sourceEvidenceIds)
      )
        throw new Error("IDEMPOTENCY_KEY_REUSED");
      return { revision: existingDecision.fieldRevision };
    }
    const fieldState = await ctx.db
      .query("equipmentFieldStates")
      .withIndex("by_equipment_and_field", (q) =>
        q.eq("equipmentId", args.equipmentId).eq("field", args.field),
      )
      .unique();
    const currentRevision = fieldState?.revision ?? 0;
    if (currentRevision !== args.expectedRevision) throw new Error("CONFLICT");
    const revision = currentRevision + 1;
    const decidedAt = Date.now();
    await ctx.db.insert("engineerDecisions", {
      firmId: args.firmId,
      visitId: args.visitId,
      equipmentId: args.equipmentId,
      field: args.field,
      action: decisionAction,
      revision,
      fieldRevision: revision,
      actor: identity.subject,
      decidedAt,
      sourceEvidenceIds,
      idempotencyKey: args.idempotencyKey,
    });
    const nextState = {
      firmId: args.firmId,
      visitId: args.visitId,
      equipmentId: args.equipmentId,
      field: args.field,
      state: args.state,
      value: undefined,
      sourceEvidenceIds,
      actor: identity.subject,
      updatedAt: decidedAt,
      revision,
    };
    if (fieldState) await ctx.db.patch(fieldState._id, nextState);
    else await ctx.db.insert("equipmentFieldStates", nextState);
    return { revision };
  },
});
