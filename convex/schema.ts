import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { valueTypeValidator } from "./values";

export const roleValidator = v.union(
  v.literal("owner"),
  v.literal("admin"),
  v.literal("segment_lead"),
  v.literal("lead_engineer"),
  v.literal("engineer"),
);
export const inviteRoleValidator = v.union(
  v.literal("admin"),
  v.literal("segment_lead"),
  v.literal("lead_engineer"),
  v.literal("engineer"),
);

export default defineSchema({
  firms: defineTable({
    name: v.string(),
    ownerSubject: v.string(),
    createdAt: v.number(),
  }),
  memberships: defineTable({
    firmId: v.id("firms"),
    subject: v.string(),
    email: v.optional(v.string()),
    // Display name from the sign-in provider, refreshed by firms.syncProfile.
    name: v.optional(v.string()),
    // Roles from the RBAC sheet (decision 2026-11-11): owner and admin are
    // Enterprise; see convex/access.ts for what each role may do.
    role: roleValidator,
    // Segments the person belongs to. A person can be in several.
    segmentIds: v.optional(v.array(v.id("segments"))),
    status: v.union(v.literal("active"), v.literal("inactive")),
    createdAt: v.number(),
  })
    .index("by_firm_and_subject", ["firmId", "subject"])
    .index("by_subject", ["subject"]),
  invitations: defineTable({
    firmId: v.id("firms"),
    email: v.string(),
    role: inviteRoleValidator,
    segmentIds: v.optional(v.array(v.id("segments"))),
    token: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("cancelled"),
    ),
    createdBy: v.string(),
    createdAt: v.number(),
    expiresAt: v.number(),
    acceptedSubject: v.optional(v.string()),
    acceptedAt: v.optional(v.number()),
    clerkInvitationId: v.optional(v.string()),
  })
    .index("by_firm", ["firmId"])
    .index("by_firm_and_email", ["firmId", "email"])
    .index("by_token", ["token"]),
  projects: defineTable({
    firmId: v.id("firms"),
    name: v.string(),
    siteName: v.string(),
    number: v.optional(v.string()),
    status: v.optional(
      v.union(v.literal("active"), v.literal("on_hold"), v.literal("closed")),
    ),
    // Baseline (decision 21): until a project is baselined, equipment details
    // and specification values are edited directly. Once baselined, every
    // change goes through change review.
    baselinedAt: v.optional(v.number()),
    baselinedBy: v.optional(v.string()),
    baselinedByLabel: v.optional(v.string()),
    baselineLabel: v.optional(v.string()),
    // A project belongs to at most one segment. Unset on projects made before
    // segments existed: Enterprise, Segment Leads and people on it see those.
    segmentId: v.optional(v.id("segments")),
    // Project-specific milestone type names, remembered for the timeline.
    customMilestoneTypes: v.optional(v.array(v.string())),
    createdBy: v.string(),
    createdAt: v.number(),
  })
    .index("by_firm", ["firmId"])
    .index("by_segment", ["segmentId"]),
  // Capacity planning (decision 23): a share of each person's working time
  // booked on a project for a date range. Percent, not hours; no timesheets.
  projectAllocations: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    subject: v.string(),
    percent: v.number(),
    startDate: v.string(),
    endDate: v.string(),
    createdBy: v.string(),
    createdAt: v.number(),
  })
    .index("by_firm", ["firmId"])
    .index("by_project", ["projectId"]),
  // INC-012: simple project deadlines (permit, tender, IFC and similar). A
  // manual list, not a schedule: no dependencies and no automatic date moves.
  // "Missed" is worked out on screen and never stored.
  projectMilestones: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    kind: v.union(
      v.literal("permit"),
      v.literal("tender"),
      v.literal("ifc"),
      v.literal("client_review"),
      v.literal("stage_end"),
      v.literal("coordination_meeting"),
      v.literal("substantial_completion"),
      v.literal("other"),
      v.literal("custom"),
    ),
    // Name of a project-specific type when kind is "custom".
    customLabel: v.optional(v.string()),
    title: v.string(),
    date: v.string(),
    stageId: v.optional(v.id("projectStages")),
    status: v.union(
      v.literal("planned"),
      v.literal("done"),
      v.literal("cancelled"),
    ),
    doneDate: v.optional(v.string()),
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_project", ["projectId"]),
  projectMilestoneEvents: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    milestoneId: v.id("projectMilestones"),
    action: v.union(
      v.literal("created"),
      v.literal("date_changed"),
      v.literal("details_changed"),
      v.literal("done"),
      v.literal("reopened"),
      v.literal("cancelled"),
    ),
    from: v.optional(v.string()),
    to: v.optional(v.string()),
    reason: v.optional(v.string()),
    actor: v.string(),
    actorLabel: v.string(),
    occurredAt: v.number(),
  }).index("by_milestone", ["milestoneId"]),
  // Company > segments > projects (decision 2026-11-11). Enterprise members
  // create and rename segments. Archived segments keep their projects.
  segments: defineTable({
    firmId: v.id("firms"),
    name: v.string(),
    archived: v.optional(v.boolean()),
    createdBy: v.string(),
    createdAt: v.number(),
  }).index("by_firm", ["firmId"]),
  // People put on a project by a Segment Lead or Enterprise. Removal is
  // recorded, never deleted.
  projectMembers: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    subject: v.string(),
    active: v.boolean(),
    addedBy: v.string(),
    addedAt: v.number(),
    removedBy: v.optional(v.string()),
    removedAt: v.optional(v.number()),
  })
    .index("by_project", ["projectId"])
    .index("by_project_and_subject", ["projectId", "subject"])
    .index("by_firm_and_subject", ["firmId", "subject"]),
  projectEquipment: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    equipmentTag: v.optional(v.string()),
    discipline: v.optional(v.string()),
    equipmentType: v.optional(v.string()),
    room: v.optional(v.string()),
    system: v.optional(v.string()),
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_firm_and_project", ["firmId", "projectId"])
    .index("by_project", ["projectId"]),
  projectEquipmentEvents: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    equipmentId: v.id("projectEquipment"),
    action: v.union(
      v.literal("created"),
      v.literal("import_row_linked"),
      v.literal("change_approved"),
      v.literal("draft_edited"),
      v.literal("value_set"),
    ),
    // For draft_edited: the register fields that changed, before and after.
    changes: v.optional(
      v.array(
        v.object({
          field: v.string(),
          before: v.optional(v.string()),
          after: v.optional(v.string()),
        }),
      ),
    ),
    importRowId: v.optional(v.id("projectImportRows")),
    proposalId: v.optional(v.id("projectChangeProposals")),
    actor: v.string(),
    occurredAt: v.number(),
  }).index("by_project_and_equipment", ["projectId", "equipmentId"]),
  projectImports: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    fileName: v.string(),
    fileSize: v.number(),
    headers: v.array(v.string()),
    mapping: v.array(v.object({ field: v.string(), column: v.string() })),
    idempotencyKey: v.string(),
    status: v.union(v.literal("complete"), v.literal("needs_attention")),
    counts: v.object({
      created: v.number(),
      linked: v.number(),
      alreadyImported: v.number(),
      skipped: v.number(),
      unresolved: v.number(),
      failed: v.number(),
    }),
    importedBy: v.string(),
    importedAt: v.number(),
  })
    .index("by_project", ["projectId"])
    .index("by_project_and_idempotency", ["projectId", "idempotencyKey"]),
  projectImportRows: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    importId: v.id("projectImports"),
    rowNumber: v.number(),
    sourceValues: v.array(v.string()),
    fingerprint: v.string(),
    sourceKey: v.optional(v.string()),
    outcome: v.union(
      v.literal("created"),
      v.literal("linked"),
      v.literal("already_imported"),
      v.literal("skipped"),
      v.literal("unresolved"),
      v.literal("failed"),
    ),
    equipmentId: v.optional(v.id("projectEquipment")),
    candidateIds: v.array(v.id("projectEquipment")),
    errors: v.array(v.string()),
    resolvedBy: v.optional(v.string()),
    resolvedAt: v.optional(v.number()),
  })
    .index("by_import", ["importId"])
    .index("by_project_and_fingerprint", ["projectId", "fingerprint"])
    .index("by_project_and_source_key", ["projectId", "sourceKey"])
    .index("by_equipment", ["equipmentId"]),
  projectSources: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    title: v.string(),
    revision: v.optional(v.string()),
    sourceDate: v.optional(v.string()),
    citation: v.optional(v.string()),
    url: v.optional(v.string()),
    createdBy: v.string(),
    createdAt: v.number(),
  }).index("by_project", ["projectId"]),
  projectSpecRevisions: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    equipmentId: v.id("projectEquipment"),
    field: v.string(),
    value: v.union(v.string(), v.number(), v.boolean()),
    valueType: valueTypeValidator,
    unit: v.optional(v.string()),
    sourceId: v.optional(v.id("projectSources")),
    reason: v.string(),
    createdBy: v.string(),
    createdByLabel: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_equipment", ["equipmentId"])
    .index("by_project", ["projectId"]),
  projectSpecApprovals: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    equipmentId: v.id("projectEquipment"),
    field: v.string(),
    revisionId: v.id("projectSpecRevisions"),
    previousApprovalId: v.optional(v.id("projectSpecApprovals")),
    reason: v.string(),
    reviewedBy: v.string(),
    reviewedByLabel: v.optional(v.string()),
    reviewedAt: v.number(),
  })
    .index("by_equipment", ["equipmentId"])
    .index("by_project", ["projectId"]),
  projectChangeProposals: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    equipmentId: v.id("projectEquipment"),
    kind: v.union(v.literal("specification"), v.literal("register")),
    field: v.string(),
    value: v.union(v.string(), v.number(), v.boolean()),
    valueType: valueTypeValidator,
    unit: v.optional(v.string()),
    sourceId: v.optional(v.id("projectSources")),
    importRowId: v.optional(v.id("projectImportRows")),
    reason: v.string(),
    // The current value the proposal was made against. Approval fails with a
    // conflict if the record moved on since.
    expectedApprovalId: v.optional(v.id("projectSpecApprovals")),
    expectedValue: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("returned"),
      v.literal("approved"),
      v.literal("rejected"),
      v.literal("withdrawn"),
    ),
    idempotencyKey: v.string(),
    proposedBy: v.string(),
    proposedByLabel: v.string(),
    proposedAt: v.number(),
    updatedAt: v.number(),
    decidedBy: v.optional(v.string()),
    decidedByLabel: v.optional(v.string()),
    decidedAt: v.optional(v.number()),
    decisionReason: v.optional(v.string()),
    revisionId: v.optional(v.id("projectSpecRevisions")),
    approvalId: v.optional(v.id("projectSpecApprovals")),
  })
    .index("by_project_and_status", ["projectId", "status"])
    .index("by_project_and_key", ["projectId", "idempotencyKey"])
    .index("by_equipment", ["equipmentId"])
    .index("by_import_row", ["importRowId"]),
  projectChangeEvents: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    proposalId: v.id("projectChangeProposals"),
    action: v.union(
      v.literal("proposed"),
      v.literal("resubmitted"),
      v.literal("returned"),
      v.literal("rejected"),
      v.literal("withdrawn"),
      v.literal("approved"),
      v.literal("edited_and_approved"),
    ),
    value: v.optional(v.union(v.string(), v.number(), v.boolean())),
    unit: v.optional(v.string()),
    reason: v.string(),
    actor: v.string(),
    actorLabel: v.string(),
    occurredAt: v.number(),
  }).index("by_proposal", ["proposalId"]),
  // Engineering outputs (drawings, calculations, schedules) a project tracks.
  // INC-006 holds the owner and the context used to suggest change impacts;
  // INC-007 adds stages, reviewers and due dates.
  projectDeliverables: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    title: v.string(),
    discipline: v.optional(v.string()),
    ownerSubject: v.optional(v.string()),
    ownerLabel: v.optional(v.string()),
    // INC-007: place in the project's stages, reviewer, due date and work state.
    stageId: v.optional(v.id("projectStages")),
    reviewerSubject: v.optional(v.string()),
    reviewerLabel: v.optional(v.string()),
    dueDate: v.optional(v.string()),
    workStatus: v.optional(
      v.union(
        v.literal("not_started"),
        v.literal("in_progress"),
        v.literal("submitted"),
        v.literal("returned"),
        v.literal("accepted"),
      ),
    ),
    active: v.boolean(),
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_project", ["projectId"])
    .index("by_project_and_owner", ["projectId", "ownerSubject"])
    .index("by_firm_and_owner", ["firmId", "ownerSubject"])
    .index("by_firm_and_reviewer", ["firmId", "reviewerSubject"]),
  projectStages: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    name: v.string(),
    order: v.number(),
    createdBy: v.string(),
    createdAt: v.number(),
  }).index("by_project", ["projectId"]),
  // One submitted output revision. Never edited after submission except for the
  // reviewer's decision; a later revision is a new row.
  projectDeliverableSubmissions: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    deliverableId: v.id("projectDeliverables"),
    seq: v.number(),
    revisionLabel: v.string(),
    documentRef: v.string(),
    // An uploaded file for this revision, when the output is attached rather
    // than referenced by document number or link.
    fileId: v.optional(v.id("_storage")),
    fileName: v.optional(v.string()),
    fileSize: v.optional(v.number()),
    fileType: v.optional(v.string()),
    note: v.optional(v.string()),
    status: v.union(
      v.literal("submitted"),
      v.literal("accepted"),
      v.literal("returned"),
      v.literal("superseded"),
    ),
    submittedBy: v.string(),
    submittedByLabel: v.string(),
    submittedAt: v.number(),
    decidedBy: v.optional(v.string()),
    decidedByLabel: v.optional(v.string()),
    decidedAt: v.optional(v.number()),
    decisionComment: v.optional(v.string()),
  }).index("by_deliverable", ["deliverableId"]),
  // Discussion on a deliverable. Comments are kept; nothing here changes the
  // deliverable's state.
  projectDeliverableComments: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    deliverableId: v.id("projectDeliverables"),
    body: v.string(),
    authorSubject: v.string(),
    authorLabel: v.string(),
    createdAt: v.number(),
  }).index("by_deliverable", ["deliverableId"]),
  projectDeliverableEvents: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    deliverableId: v.id("projectDeliverables"),
    action: v.union(
      v.literal("created"),
      v.literal("owner_changed"),
      v.literal("reviewer_changed"),
      v.literal("due_date_changed"),
      v.literal("stage_changed"),
      v.literal("status_changed"),
      v.literal("submitted"),
      v.literal("accepted"),
      v.literal("returned"),
      v.literal("revision_started"),
    ),
    from: v.optional(v.string()),
    to: v.optional(v.string()),
    reason: v.optional(v.string()),
    actor: v.string(),
    actorLabel: v.string(),
    occurredAt: v.number(),
  }).index("by_deliverable", ["deliverableId"]),
});
