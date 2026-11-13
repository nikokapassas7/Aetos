import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import {
  memberLabel,
  projectAccessFor,
  requireFirmMembership,
  requireProjectAccess,
  canApproveChange,
  proposerRole,
} from "./access";
import { MAX_LENGTHS } from "./projectRegister";
import { matchesValueType, valueTypeValidator, type ValueType } from "./values";

// Change review (INC-005). An engineer proposes a source-backed change to an
// equipment record; a named project reviewer approves, edits and approves,
// rejects or returns it. Nothing changes the record until approval, and an
// approval made against a value that has since moved on is refused.

type Scope = { firmId: Id<"firms">; projectId: Id<"projects"> };
type Value = string | number | boolean;
type Kind = "specification" | "register";
type RegisterField = keyof typeof MAX_LENGTHS;
type Identity = { subject: string; name?: string; email?: string };

const REGISTER_FIELDS = Object.keys(MAX_LENGTHS) as RegisterField[];
const MAX_OPEN_PER_EQUIPMENT = 200;
const MAX_LISTED = 200;

const projectScope = { firmId: v.id("firms"), projectId: v.id("projects") };
const valueValidator = v.union(v.string(), v.number(), v.boolean());

function labelOf(identity: Identity, fallback = "Project member") {
  return identity.name || identity.email || fallback;
}

function text(value: string | undefined, limit: number, required = false) {
  const result = value?.trim();
  if ((required && !result) || (result && result.length > limit))
    throw new Error("INVALID_DETAILS");
  return result || undefined;
}

function checkValue(
  kind: Kind,
  field: string,
  value: Value,
  valueType: ValueType,
  unit: string | undefined,
) {
  if (kind === "register") {
    if (!REGISTER_FIELDS.includes(field as RegisterField))
      throw new Error("INVALID_FIELD");
    if (valueType !== "text" || typeof value !== "string")
      throw new Error("INVALID_VALUE_TYPE");
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > MAX_LENGTHS[field as RegisterField])
      throw new Error("INVALID_VALUE_TYPE");
    return { value: trimmed, unit: undefined };
  }
  if (!matchesValueType(valueType, value))
    throw new Error("INVALID_VALUE_TYPE");
  const cleanUnit = text(unit, 40);
  if (valueType === "number" && !cleanUnit) throw new Error("UNIT_REQUIRED");
  return {
    value: typeof value === "string" ? value.trim() : value,
    unit: cleanUnit,
  };
}

export async function equipmentIn(
  ctx: QueryCtx,
  scope: Scope,
  equipmentId: Id<"projectEquipment">,
) {
  const equipment = await ctx.db.get(equipmentId);
  if (
    !equipment ||
    equipment.firmId !== scope.firmId ||
    equipment.projectId !== scope.projectId
  )
    throw new Error("FORBIDDEN");
  return equipment;
}

async function proposalIn(
  ctx: QueryCtx,
  scope: Scope,
  proposalId: Id<"projectChangeProposals">,
) {
  const proposal = await ctx.db.get(proposalId);
  if (
    !proposal ||
    proposal.firmId !== scope.firmId ||
    proposal.projectId !== scope.projectId
  )
    throw new Error("FORBIDDEN");
  return proposal;
}

async function sourceIn(
  ctx: QueryCtx,
  scope: Scope,
  sourceId: Id<"projectSources">,
) {
  const source = await ctx.db.get(sourceId);
  if (
    !source ||
    source.firmId !== scope.firmId ||
    source.projectId !== scope.projectId
  )
    throw new Error("FORBIDDEN");
  const check = await ctx.db
    .query("projectSourceChecks")
    .withIndex("by_source", (q) => q.eq("sourceId", sourceId))
    .order("desc")
    .first();
  return { ...source, status: check?.status ?? ("unverified" as const), check };
}

// The approved value a proposal would replace, as it stands now.
async function currentSpec(
  ctx: QueryCtx,
  equipmentId: Id<"projectEquipment">,
  field: string,
) {
  const approvals = await ctx.db
    .query("projectSpecApprovals")
    .withIndex("by_equipment", (q) => q.eq("equipmentId", equipmentId))
    .order("desc")
    .take(201);
  if (approvals.length > 200) throw new Error("RECORD_LIMIT_REACHED");
  const approval = approvals.find((row) => row.field === field);
  if (!approval) return null;
  const revision = await ctx.db.get(approval.revisionId);
  return revision ? { approval, revision } : null;
}

async function isStale(ctx: QueryCtx, proposal: Doc<"projectChangeProposals">) {
  if (proposal.kind === "register") {
    const equipment = await ctx.db.get(proposal.equipmentId);
    const now = equipment?.[proposal.field as RegisterField] ?? "";
    return now !== (proposal.expectedValue ?? "");
  }
  const current = await currentSpec(ctx, proposal.equipmentId, proposal.field);
  return current?.approval._id !== proposal.expectedApprovalId;
}

export async function snapshot(
  ctx: QueryCtx,
  kind: Kind,
  equipment: Doc<"projectEquipment">,
  field: string,
) {
  if (kind === "register")
    return {
      expectedValue: equipment[field as RegisterField],
      currentValue: equipment[field as RegisterField] as Value | undefined,
    };
  const current = await currentSpec(ctx, equipment._id, field);
  return {
    expectedApprovalId: current?.approval._id,
    currentValue: current?.revision.value,
    currentUnit: current?.revision.unit,
  };
}

async function recordEvent(
  ctx: MutationCtx,
  proposal: Doc<"projectChangeProposals">,
  action: Doc<"projectChangeEvents">["action"],
  identity: Identity,
  reason: string,
  value?: { value: Value; unit?: string },
) {
  await ctx.db.insert("projectChangeEvents", {
    firmId: proposal.firmId,
    projectId: proposal.projectId,
    proposalId: proposal._id,
    action,
    value: value?.value,
    unit: value?.unit,
    reason,
    actor: identity.subject,
    actorLabel: labelOf(identity),
    occurredAt: Date.now(),
  });
}

export async function createProposal(
  ctx: MutationCtx,
  scope: Scope,
  identity: Identity,
  input: {
    equipment: Doc<"projectEquipment">;
    kind: Kind;
    field: string;
    value: Value;
    valueType: ValueType;
    unit?: string;
    sourceId?: Id<"projectSources">;
    importRowId?: Id<"projectImportRows">;
    discrepancyId?: Id<"siteDiscrepancies">;
    reason: string;
    idempotencyKey: string;
  },
) {
  const existing = await ctx.db
    .query("projectChangeProposals")
    .withIndex("by_project_and_key", (q) =>
      q
        .eq("projectId", scope.projectId)
        .eq("idempotencyKey", input.idempotencyKey),
    )
    .first();
  if (existing) return { id: existing._id, created: false };
  const field =
    input.kind === "specification"
      ? text(input.field, 100, true)!.toLowerCase()
      : input.field;
  const clean = checkValue(
    input.kind,
    field,
    input.value,
    input.valueType,
    input.unit,
  );
  const reason = text(input.reason, 500, true)!;
  if (!input.sourceId && !input.importRowId) throw new Error("SOURCE_REQUIRED");
  if (input.sourceId) await sourceIn(ctx, scope, input.sourceId);
  const before = await snapshot(ctx, input.kind, input.equipment, field);
  if (
    before.currentValue === clean.value &&
    ("currentUnit" in before ? before.currentUnit : undefined) === clean.unit
  )
    throw new Error("NO_CHANGE");
  const open = await ctx.db
    .query("projectChangeProposals")
    .withIndex("by_equipment", (q) => q.eq("equipmentId", input.equipment._id))
    .take(MAX_OPEN_PER_EQUIPMENT + 1);
  if (open.length > MAX_OPEN_PER_EQUIPMENT)
    throw new Error("RECORD_LIMIT_REACHED");
  const now = Date.now();
  const id = await ctx.db.insert("projectChangeProposals", {
    firmId: scope.firmId,
    projectId: scope.projectId,
    equipmentId: input.equipment._id,
    kind: input.kind,
    field,
    value: clean.value,
    valueType: input.valueType,
    unit: clean.unit,
    sourceId: input.sourceId,
    importRowId: input.importRowId,
    origin: input.discrepancyId
      ? "visit"
      : input.importRowId
        ? "import"
        : "manual",
    discrepancyId: input.discrepancyId,
    reason,
    expectedApprovalId:
      "expectedApprovalId" in before ? before.expectedApprovalId : undefined,
    expectedValue: "expectedValue" in before ? before.expectedValue : undefined,
    status: "pending",
    idempotencyKey: input.idempotencyKey,
    proposedBy: identity.subject,
    proposedByLabel: labelOf(identity),
    proposedAt: now,
    updatedAt: now,
  });
  const proposal = (await ctx.db.get(id))!;
  await recordEvent(ctx, proposal, "proposed", identity, reason, clean);
  return { id, created: true };
}

export const propose = mutation({
  args: {
    ...projectScope,
    equipmentId: v.id("projectEquipment"),
    kind: v.union(v.literal("specification"), v.literal("register")),
    field: v.string(),
    value: valueValidator,
    valueType: valueTypeValidator,
    unit: v.optional(v.string()),
    sourceId: v.optional(v.id("projectSources")),
    reason: v.string(),
    idempotencyKey: v.string(),
  },
  returns: v.id("projectChangeProposals"),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const equipment = await equipmentIn(ctx, args, args.equipmentId);
    const key = text(args.idempotencyKey, 120, true)!;
    if (!args.sourceId) throw new Error("SOURCE_REQUIRED");
    const result = await createProposal(ctx, args, identity, {
      equipment,
      kind: args.kind,
      field: args.field,
      value: args.value,
      valueType: args.valueType,
      unit: args.unit,
      sourceId: args.sourceId,
      reason: args.reason,
      idempotencyKey: `manual:${identity.subject}:${key}`,
    });
    return result.id;
  },
});

// Turns the differences on matched import rows into pending proposals. The
// record keeps its values until a reviewer approves each one. Re-running is
// safe: a difference already proposed from the same row is not proposed again.
export const proposeFromImport = mutation({
  args: { ...projectScope, importId: v.id("projectImports") },
  returns: v.object({ created: v.number(), existing: v.number() }),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const importDoc = await ctx.db.get(args.importId);
    if (
      !importDoc ||
      importDoc.firmId !== args.firmId ||
      importDoc.projectId !== args.projectId
    )
      throw new Error("FORBIDDEN");
    const rows = await ctx.db
      .query("projectImportRows")
      .withIndex("by_import", (q) => q.eq("importId", args.importId))
      .take(501);
    let created = 0;
    let existing = 0;
    for (const row of rows) {
      if (row.outcome !== "linked" || !row.equipmentId) continue;
      const equipment = await ctx.db.get(row.equipmentId);
      if (!equipment || equipment.projectId !== args.projectId) continue;
      for (const { field, column } of importDoc.mapping) {
        if (!REGISTER_FIELDS.includes(field as RegisterField)) continue;
        const index = importDoc.headers.indexOf(column);
        const value = (row.sourceValues[index] ?? "").trim();
        if (index < 0 || !value) continue;
        if (value === equipment[field as RegisterField]) continue;
        if (value.length > MAX_LENGTHS[field as RegisterField]) continue;
        const result = await createProposal(ctx, args, identity, {
          equipment,
          kind: "register",
          field,
          value,
          valueType: "text",
          importRowId: row._id,
          reason: `Imported schedule “${importDoc.fileName}”, row ${row.rowNumber}.`,
          idempotencyKey: `import:${row._id}:${field}:${value}`,
        });
        if (result.created) created += 1;
        else existing += 1;
      }
    }
    return { created, existing };
  },
});

export const decide = mutation({
  args: {
    ...projectScope,
    proposalId: v.id("projectChangeProposals"),
    action: v.union(
      v.literal("approve"),
      v.literal("edit"),
      v.literal("reject"),
      v.literal("return"),
    ),
    reason: v.string(),
    value: v.optional(valueValidator),
    unit: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity, membership } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "review",
    );
    const proposal = await proposalIn(ctx, args, args.proposalId);
    if (proposal.status !== "pending") throw new Error("NOT_PENDING");
    if (
      (args.action === "approve" || args.action === "edit") &&
      !canApproveChange(
        membership.role,
        await proposerRole(ctx, args.firmId, proposal.proposedBy),
      )
    )
      throw new Error("APPROVER_ROLE");
    const reason = text(args.reason, 500, true)!;
    const now = Date.now();
    const decision = {
      decidedBy: identity.subject,
      decidedByLabel: labelOf(identity, "Project reviewer"),
      decidedAt: now,
      decisionReason: reason,
      updatedAt: now,
    };
    if (args.action === "reject" || args.action === "return") {
      await ctx.db.patch(proposal._id, {
        ...decision,
        status: args.action === "reject" ? "rejected" : "returned",
      });
      await recordEvent(
        ctx,
        proposal,
        args.action === "reject" ? "rejected" : "returned",
        identity,
        reason,
      );
      return null;
    }
    if (await isStale(ctx, proposal)) throw new Error("CONFLICT");
    const final =
      args.action === "edit"
        ? checkValue(
            proposal.kind,
            proposal.field,
            args.value ?? proposal.value,
            proposal.valueType,
            args.unit ?? proposal.unit,
          )
        : { value: proposal.value, unit: proposal.unit };
    const equipment = await equipmentIn(ctx, args, proposal.equipmentId);
    let revisionId: Id<"projectSpecRevisions"> | undefined;
    let approvalId: Id<"projectSpecApprovals"> | undefined;
    if (proposal.kind === "specification") {
      // Same evidence bar as a direct approval (INC-002).
      if (!proposal.sourceId) throw new Error("SOURCE_REQUIRED");
      const source = await sourceIn(ctx, args, proposal.sourceId);
      if (!source.revision || !source.sourceDate || !source.citation)
        throw new Error("SOURCE_METADATA_REQUIRED");
      if (source.status !== "available" || !source.check)
        throw new Error("SOURCE_NOT_VERIFIED");
      revisionId = await ctx.db.insert("projectSpecRevisions", {
        firmId: args.firmId,
        projectId: args.projectId,
        equipmentId: equipment._id,
        field: proposal.field,
        value: final.value,
        valueType: proposal.valueType,
        unit: final.unit,
        sourceId: proposal.sourceId,
        reason: proposal.reason,
        createdBy: proposal.proposedBy,
        createdByLabel: proposal.proposedByLabel,
        createdAt: proposal.proposedAt,
      });
      approvalId = await ctx.db.insert("projectSpecApprovals", {
        firmId: args.firmId,
        projectId: args.projectId,
        equipmentId: equipment._id,
        field: proposal.field,
        revisionId,
        previousApprovalId: proposal.expectedApprovalId,
        sourceCheckId: source.check._id,
        reason,
        reviewedBy: identity.subject,
        reviewedByLabel: labelOf(identity, "Project reviewer"),
        reviewedAt: now,
      });
    } else {
      await ctx.db.patch(equipment._id, {
        [proposal.field]: final.value as string,
        updatedAt: now,
      });
      await ctx.db.insert("projectEquipmentEvents", {
        firmId: args.firmId,
        projectId: args.projectId,
        equipmentId: equipment._id,
        action: "change_approved",
        proposalId: proposal._id,
        importRowId: proposal.importRowId,
        actor: identity.subject,
        occurredAt: now,
      });
    }
    const edited =
      final.value !== proposal.value || final.unit !== proposal.unit;
    await ctx.db.patch(proposal._id, {
      ...decision,
      status: "approved",
      value: final.value,
      unit: final.unit,
      editedFrom: edited
        ? { value: proposal.value, unit: proposal.unit }
        : undefined,
      revisionId,
      approvalId,
    });
    await recordEvent(
      ctx,
      proposal,
      edited ? "edited_and_approved" : "approved",
      identity,
      reason,
      final,
    );
    return null;
  },
});

export const withdraw = mutation({
  args: {
    ...projectScope,
    proposalId: v.id("projectChangeProposals"),
    reason: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const proposal = await proposalIn(ctx, args, args.proposalId);
    if (proposal.proposedBy !== identity.subject) throw new Error("FORBIDDEN");
    if (proposal.status !== "pending" && proposal.status !== "returned")
      throw new Error("NOT_PENDING");
    const reason = text(args.reason, 500, true)!;
    await ctx.db.patch(proposal._id, {
      status: "withdrawn",
      updatedAt: Date.now(),
    });
    await recordEvent(ctx, proposal, "withdrawn", identity, reason);
    return null;
  },
});

// The proposer answers a return, or brings a stale proposal up to date with
// the value that is current now. Either way the reviewer sees it again.
export const resubmit = mutation({
  args: {
    ...projectScope,
    proposalId: v.id("projectChangeProposals"),
    value: valueValidator,
    unit: v.optional(v.string()),
    sourceId: v.optional(v.id("projectSources")),
    reason: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity } = await requireProjectAccess(
      ctx,
      args.firmId,
      args.projectId,
      "edit",
    );
    const proposal = await proposalIn(ctx, args, args.proposalId);
    if (proposal.proposedBy !== identity.subject) throw new Error("FORBIDDEN");
    if (
      proposal.status !== "returned" &&
      !(proposal.status === "pending" && (await isStale(ctx, proposal)))
    )
      throw new Error("NOT_PENDING");
    const clean = checkValue(
      proposal.kind,
      proposal.field,
      args.value,
      proposal.valueType,
      args.unit,
    );
    const reason = text(args.reason, 500, true)!;
    const sourceId = args.sourceId ?? proposal.sourceId;
    if (sourceId) await sourceIn(ctx, args, sourceId);
    const equipment = await equipmentIn(ctx, args, proposal.equipmentId);
    const before = await snapshot(
      ctx,
      proposal.kind,
      equipment,
      proposal.field,
    );
    if (
      before.currentValue === clean.value &&
      ("currentUnit" in before ? before.currentUnit : undefined) === clean.unit
    )
      throw new Error("NO_CHANGE");
    await ctx.db.patch(proposal._id, {
      value: clean.value,
      unit: clean.unit,
      sourceId,
      reason,
      expectedApprovalId:
        "expectedApprovalId" in before ? before.expectedApprovalId : undefined,
      expectedValue:
        "expectedValue" in before ? before.expectedValue : undefined,
      status: "pending",
      decidedBy: undefined,
      decidedByLabel: undefined,
      decidedAt: undefined,
      decisionReason: undefined,
      updatedAt: Date.now(),
    });
    await recordEvent(ctx, proposal, "resubmitted", identity, reason, clean);
    return null;
  },
});

export const setReviewer = mutation({
  args: { ...projectScope, subject: v.string(), active: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { identity, membership } = await requireFirmMembership(
      ctx,
      args.firmId,
    );
    const project = await ctx.db.get(args.projectId);
    if (!project || project.firmId !== args.firmId)
      throw new Error("FORBIDDEN");
    // Enterprise, or the Segment Lead over this project, names reviewers.
    if (!(await projectAccessFor(ctx, membership, project)).canAssignPeople)
      throw new Error("FORBIDDEN");
    const member = await ctx.db
      .query("memberships")
      .withIndex("by_firm_and_subject", (q) =>
        q.eq("firmId", args.firmId).eq("subject", args.subject),
      )
      .unique();
    if (!member || (args.active && member.status !== "active"))
      throw new Error("FORBIDDEN");
    const existing = await ctx.db
      .query("projectReviewers")
      .withIndex("by_project_and_subject", (q) =>
        q.eq("projectId", args.projectId).eq("subject", args.subject),
      )
      .first();
    const now = Date.now();
    const label =
      member.subject === identity.subject
        ? labelOf(identity, memberLabel(member))
        : memberLabel(member);
    if (!existing) {
      if (!args.active) return null;
      await ctx.db.insert("projectReviewers", {
        firmId: args.firmId,
        projectId: args.projectId,
        subject: args.subject,
        label,
        active: true,
        addedBy: identity.subject,
        addedAt: now,
      });
      return null;
    }
    if (existing.active === args.active) return null;
    await ctx.db.patch(
      existing._id,
      args.active
        ? {
            active: true,
            label,
            addedBy: identity.subject,
            addedAt: now,
            removedBy: undefined,
            removedAt: undefined,
          }
        : { active: false, removedBy: identity.subject, removedAt: now },
    );
    return null;
  },
});

function normalTitle(title: string) {
  return title.trim().toLowerCase().replace(/\s+/g, " ");
}

// A later revision of the same document (same title, later date, or same date
// recorded later). It is a prompt for review, never a replacement.
function newerSourceFor(
  source: Doc<"projectSources">,
  sources: Doc<"projectSources">[],
) {
  const later = sources.filter(
    (other) =>
      other._id !== source._id &&
      normalTitle(other.title) === normalTitle(source.title) &&
      ((other.sourceDate ?? "") > (source.sourceDate ?? "") ||
        ((other.sourceDate ?? "") === (source.sourceDate ?? "") &&
          other.createdAt > source.createdAt)),
  );
  later.sort(
    (a, b) =>
      (b.sourceDate ?? "").localeCompare(a.sourceDate ?? "") ||
      b.createdAt - a.createdAt,
  );
  const newest = later[0];
  return newest
    ? {
        _id: newest._id,
        title: newest.title,
        revision: newest.revision,
        sourceDate: newest.sourceDate,
      }
    : undefined;
}

function equipmentSummary(equipment: Doc<"projectEquipment"> | null) {
  return equipment
    ? {
        _id: equipment._id,
        label:
          equipment.equipmentTag ||
          equipment.equipmentType ||
          equipment.description ||
          "Equipment",
        equipmentType: equipment.equipmentType,
        room: equipment.room,
        system: equipment.system,
      }
    : null;
}

export const queue = query({
  args: {
    ...projectScope,
    equipmentId: v.optional(v.id("projectEquipment")),
  },
  handler: async (ctx, args) => {
    const { identity, membership, canAssignPeople, reviewer } =
      await requireProjectAccess(ctx, args.firmId, args.projectId, "view");
    const roles = new Map<string, Doc<"memberships">["role"] | undefined>();
    const roleOf = async (subject: string) => {
      if (!roles.has(subject))
        roles.set(subject, await proposerRole(ctx, args.firmId, subject));
      return roles.get(subject);
    };
    let proposals: Doc<"projectChangeProposals">[];
    if (args.equipmentId) {
      await equipmentIn(ctx, args, args.equipmentId);
      proposals = await ctx.db
        .query("projectChangeProposals")
        .withIndex("by_equipment", (q) =>
          q.eq("equipmentId", args.equipmentId!),
        )
        .order("desc")
        .take(MAX_LISTED);
    } else {
      proposals = [];
      for (const status of [
        "pending",
        "returned",
        "approved",
        "rejected",
        "withdrawn",
      ] as const)
        proposals.push(
          ...(await ctx.db
            .query("projectChangeProposals")
            .withIndex("by_project_and_status", (q) =>
              q.eq("projectId", args.projectId).eq("status", status),
            )
            .order("desc")
            .take(
              status === "pending" || status === "returned" ? MAX_LISTED : 50,
            )),
        );
    }
    proposals.sort((a, b) => b.updatedAt - a.updatedAt);

    const sources = await ctx.db
      .query("projectSources")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(MAX_LISTED);
    const sourceView = async (sourceId: Id<"projectSources"> | undefined) => {
      if (!sourceId) return undefined;
      const source = await sourceIn(ctx, args, sourceId);
      return {
        _id: source._id,
        title: source.title,
        revision: source.revision,
        sourceDate: source.sourceDate,
        citation: source.citation,
        url: source.url,
        status: source.status,
        newerSource: newerSourceFor(source, sources),
      };
    };

    const items = [];
    for (const proposal of proposals) {
      const equipment = await ctx.db.get(proposal.equipmentId);
      let current: { value?: Value; unit?: string; source?: string } = {};
      if (proposal.kind === "register") {
        current = { value: equipment?.[proposal.field as RegisterField] };
      } else {
        const spec = await currentSpec(
          ctx,
          proposal.equipmentId,
          proposal.field,
        );
        if (spec) {
          const source = spec.revision.sourceId
            ? await ctx.db.get(spec.revision.sourceId)
            : null;
          current = {
            value: spec.revision.value,
            unit: spec.revision.unit,
            source: source
              ? `${source.title} · Rev ${(source.revision ?? "").trim().replace(/^rev(ision)?\.?\s*/i, "") || "not recorded"}`
              : undefined,
          };
        }
      }
      const importRow = proposal.importRowId
        ? await ctx.db.get(proposal.importRowId)
        : null;
      const importDoc = importRow ? await ctx.db.get(importRow.importId) : null;
      const events = await ctx.db
        .query("projectChangeEvents")
        .withIndex("by_proposal", (q) => q.eq("proposalId", proposal._id))
        .take(50);
      const open = proposal.status === "pending";
      items.push({
        ...proposal,
        equipment: equipmentSummary(equipment),
        current,
        stale: open ? await isStale(ctx, proposal) : false,
        source: await sourceView(proposal.sourceId),
        importRow:
          importRow && importDoc
            ? {
                fileName: importDoc.fileName,
                rowNumber: importRow.rowNumber,
              }
            : undefined,
        events,
        mine: proposal.proposedBy === identity.subject,
        canApprove:
          reviewer &&
          canApproveChange(membership.role, await roleOf(proposal.proposedBy)),
      });
    }

    // Approved values whose cited source has a newer revision or failed its
    // last check. Signals only: the approved value stays current.
    const signals = [];
    const approvals = await ctx.db
      .query("projectSpecApprovals")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .take(1000);
    const seen = new Set<string>();
    for (const approval of approvals) {
      if (args.equipmentId && approval.equipmentId !== args.equipmentId)
        continue;
      const key = `${approval.equipmentId}:${approval.field}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const revision = await ctx.db.get(approval.revisionId);
      if (!revision?.sourceId) continue;
      const source = await sourceView(revision.sourceId);
      if (!source) continue;
      const problem =
        source.status === "superseded" ||
        source.status === "missing" ||
        source.status === "inaccessible";
      if (!source.newerSource && !problem) continue;
      signals.push({
        equipment: equipmentSummary(await ctx.db.get(approval.equipmentId)),
        field: approval.field,
        value: revision.value,
        unit: revision.unit,
        valueType: revision.valueType,
        source,
      });
    }

    const reviewerRows = await ctx.db
      .query("projectReviewers")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .take(50);
    return {
      canReview: reviewer,
      canManageReviewers: canAssignPeople,
      viewer: identity.subject,
      reviewers: await Promise.all(
        reviewerRows
          .filter((row) => row.active)
          .map(async (row) => {
            const member = await ctx.db
              .query("memberships")
              .withIndex("by_firm_and_subject", (q) =>
                q.eq("firmId", args.firmId).eq("subject", row.subject),
              )
              .unique();
            return {
              subject: row.subject,
              label: member?.name || row.label,
            };
          }),
      ),
      proposals: items,
      signals,
      sources: sources.map((source) => ({
        _id: source._id,
        title: source.title,
        revision: source.revision,
        sourceDate: source.sourceDate,
      })),
    };
  },
});
