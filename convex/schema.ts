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
    // INC-014: optional project details. A banner is an optional rendering.
    number: v.optional(v.string()),
    description: v.optional(v.string()),
    status: v.optional(
      v.union(v.literal("active"), v.literal("on_hold"), v.literal("closed")),
    ),
    bannerStorageId: v.optional(v.id("_storage")),
    // INC-012: project-specific milestone types added to the built-in ones.
    customMilestoneTypes: v.optional(v.array(v.string())),
    // A project belongs to at most one segment. Unset on projects made before
    // segments existed: Enterprise, Segment Leads and people on it see those.
    segmentId: v.optional(v.id("segments")),
    createdBy: v.string(),
    createdAt: v.number(),
  })
    .index("by_firm", ["firmId"])
    .index("by_segment", ["segmentId"]),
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
  siteVisits: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    title: v.string(),
    leadSubject: v.string(),
    equipmentListState: v.union(
      v.literal("awaiting_import"),
      v.literal("imported"),
    ),
    // INC-012: optional planned date (YYYY-MM-DD), shown on the project timeline.
    plannedDate: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_firm", ["firmId"])
    .index("by_project", ["projectId"])
    .index("by_project_and_lead", ["projectId", "leadSubject"]),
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
    issuePackageId: v.optional(v.id("projectIssuePackages")),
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
  projectEquipment: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    equipmentTag: v.optional(v.string()),
    discipline: v.optional(v.string()),
    equipmentType: v.optional(v.string()),
    description: v.optional(v.string()),
    buildingArea: v.optional(v.string()),
    room: v.optional(v.string()),
    system: v.optional(v.string()),
    location: v.optional(v.string()),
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
      v.literal("visit_equipment_linked"),
      v.literal("change_approved"),
      v.literal("draft_edited"),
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
    visitEquipmentId: v.optional(v.id("equipment")),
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
  projectEquipmentVisitLinks: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    equipmentId: v.id("projectEquipment"),
    visitId: v.id("siteVisits"),
    visitEquipmentId: v.id("equipment"),
    linkedBy: v.string(),
    linkedAt: v.number(),
  })
    .index("by_visit", ["visitId"])
    .index("by_visit_equipment", ["visitEquipmentId"])
    .index("by_equipment", ["equipmentId"])
    .index("by_project", ["projectId"]),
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
  projectSourceChecks: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    sourceId: v.id("projectSources"),
    status: v.union(
      v.literal("available"),
      v.literal("unverified"),
      v.literal("missing"),
      v.literal("inaccessible"),
      v.literal("superseded"),
    ),
    reason: v.string(),
    actor: v.string(),
    actorLabel: v.optional(v.string()),
    checkedAt: v.number(),
  })
    .index("by_source", ["sourceId"])
    .index("by_project", ["projectId"]),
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
    sourceCheckId: v.id("projectSourceChecks"),
    reason: v.string(),
    reviewedBy: v.string(),
    reviewedByLabel: v.optional(v.string()),
    reviewedAt: v.number(),
  })
    .index("by_equipment", ["equipmentId"])
    .index("by_project", ["projectId"]),
  // Named project reviewers hold technical approval authority for a project
  // (decision 2026-10-28). Removal is recorded, never deleted.
  projectReviewers: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    subject: v.string(),
    label: v.string(),
    active: v.boolean(),
    addedBy: v.string(),
    addedAt: v.number(),
    removedBy: v.optional(v.string()),
    removedAt: v.optional(v.number()),
  })
    .index("by_project", ["projectId"])
    .index("by_project_and_subject", ["projectId", "subject"])
    .index("by_firm_and_subject", ["firmId", "subject"]),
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
    origin: v.union(
      v.literal("manual"),
      v.literal("import"),
      v.literal("visit"),
    ),
    discrepancyId: v.optional(v.id("siteDiscrepancies")),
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
    editedFrom: v.optional(
      v.object({
        value: v.union(v.string(), v.number(), v.boolean()),
        unit: v.optional(v.string()),
      }),
    ),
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
    rooms: v.array(v.string()),
    systems: v.array(v.string()),
    equipmentIds: v.array(v.id("projectEquipment")),
    // INC-007: place in the project's stages, reviewer, due date and work state.
    stageId: v.optional(v.id("projectStages")),
    reviewerSubject: v.optional(v.string()),
    reviewerLabel: v.optional(v.string()),
    dueDate: v.optional(v.string()),
    // INC-008: an optional deliverable does not hold up stage readiness.
    required: v.optional(v.boolean()),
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
  // Firm stage/deliverable templates. A template is never edited: saving a
  // change adds a new version, and projects keep the copy they instantiated.
  projectStageTemplates: defineTable({
    firmId: v.id("firms"),
    key: v.string(),
    version: v.number(),
    name: v.string(),
    stages: v.array(
      v.object({
        name: v.string(),
        deliverables: v.array(
          v.object({ title: v.string(), discipline: v.optional(v.string()) }),
        ),
      }),
    ),
    createdBy: v.string(),
    createdAt: v.number(),
  }).index("by_firm_and_key", ["firmId", "key"]),
  projectStages: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    name: v.string(),
    order: v.number(),
    templateId: v.optional(v.id("projectStageTemplates")),
    templateRef: v.optional(v.string()),
    templateVersion: v.optional(v.number()),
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
  projectDeliverableDependencies: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    deliverableId: v.id("projectDeliverables"),
    dependsOnId: v.id("projectDeliverables"),
    createdBy: v.string(),
    createdAt: v.number(),
  })
    .index("by_deliverable", ["deliverableId"])
    .index("by_project", ["projectId"]),
  projectDeliverableBlockers: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    deliverableId: v.id("projectDeliverables"),
    description: v.string(),
    status: v.union(v.literal("open"), v.literal("resolved")),
    raisedBy: v.string(),
    raisedByLabel: v.string(),
    raisedAt: v.number(),
    resolution: v.optional(v.string()),
    resolvedBy: v.optional(v.string()),
    resolvedByLabel: v.optional(v.string()),
    resolvedAt: v.optional(v.number()),
  })
    .index("by_deliverable", ["deliverableId"])
    .index("by_project_and_status", ["projectId", "status"]),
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
      v.literal("required_changed"),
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
  // A potential effect of an approved change on a deliverable. Suggested by
  // matching context or linked by a person; never an assertion that the
  // output is affected. An owner records what they did about it.
  projectImpactLinks: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    proposalId: v.id("projectChangeProposals"),
    equipmentId: v.id("projectEquipment"),
    deliverableId: v.id("projectDeliverables"),
    relation: v.union(v.literal("suggested"), v.literal("manual")),
    basis: v.string(),
    disposition: v.union(
      v.literal("open"),
      v.literal("updated"),
      v.literal("not_affected"),
      v.literal("needs_clarification"),
      v.literal("waived"),
    ),
    reason: v.optional(v.string()),
    dispositionBy: v.optional(v.string()),
    dispositionByLabel: v.optional(v.string()),
    dispositionAt: v.optional(v.number()),
    createdBy: v.string(),
    createdAt: v.number(),
  })
    .index("by_proposal", ["proposalId"])
    .index("by_deliverable", ["deliverableId"])
    .index("by_project_and_disposition", ["projectId", "disposition"])
    .index("by_proposal_and_deliverable", ["proposalId", "deliverableId"]),
  projectImpactEvents: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    linkId: v.id("projectImpactLinks"),
    action: v.union(
      v.literal("linked"),
      v.literal("updated"),
      v.literal("not_affected"),
      v.literal("needs_clarification"),
      v.literal("waived"),
      v.literal("reopened"),
    ),
    reason: v.string(),
    actor: v.string(),
    actorLabel: v.string(),
    occurredAt: v.number(),
  }).index("by_link", ["linkId"]),
  // Controlled issue packages (INC-010). A package is a snapshot of exact
  // accepted revisions and is never edited; a reissue is a new package that
  // points at the one it replaces. Transmittals are a manual log of what was
  // sent: nothing here sends anything outside the system.
  projectIssuePackages: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    number: v.number(),
    title: v.string(),
    purpose: v.string(),
    stageId: v.optional(v.id("projectStages")),
    reissueOfId: v.optional(v.id("projectIssuePackages")),
    reissueReason: v.optional(v.string()),
    override: v.optional(v.object({ reason: v.string(), by: v.string() })),
    createdBy: v.string(),
    createdByLabel: v.string(),
    createdAt: v.number(),
  })
    .index("by_project", ["projectId"])
    .index("by_reissue_of", ["reissueOfId"]),
  projectIssueItems: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    packageId: v.id("projectIssuePackages"),
    deliverableId: v.id("projectDeliverables"),
    deliverableTitle: v.string(),
    submissionId: v.optional(v.id("projectDeliverableSubmissions")),
    revisionLabel: v.optional(v.string()),
    documentRef: v.optional(v.string()),
    // Why this item needed an override, if it did.
    flags: v.array(v.string()),
  }).index("by_package", ["packageId"]),
  projectTransmittals: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    packageId: v.id("projectIssuePackages"),
    recipients: v.array(
      v.object({
        name: v.string(),
        organisation: v.optional(v.string()),
        contact: v.optional(v.string()),
      }),
    ),
    method: v.union(
      v.literal("email"),
      v.literal("portal"),
      v.literal("post"),
      v.literal("hand"),
      v.literal("other"),
    ),
    sentAt: v.number(),
    purpose: v.string(),
    reference: v.optional(v.string()),
    loggedBy: v.string(),
    loggedByLabel: v.string(),
    loggedAt: v.number(),
  }).index("by_package", ["packageId"]),
  projectTransmittalEvents: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    transmittalId: v.id("projectTransmittals"),
    action: v.union(
      v.literal("receipt_confirmed"),
      v.literal("delivery_failed"),
      v.literal("note"),
    ),
    detail: v.string(),
    occurredAt: v.number(),
    actor: v.string(),
    actorLabel: v.string(),
  }).index("by_transmittal", ["transmittalId"]),
  equipment: defineTable({
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    sourceRowNumber: v.number(),
    sourceHeaders: v.array(v.string()),
    sourceValues: v.array(v.string()),
    equipmentTag: v.optional(v.string()),
    description: v.optional(v.string()),
    location: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_visit", ["visitId"]),
  evidence: defineTable({
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    clientUploadId: v.string(),
    uploadedBy: v.string(),
    sourceName: v.string(),
    contentType: v.string(),
    size: v.number(),
    status: v.union(
      v.literal("pending"),
      v.literal("uploaded"),
      v.literal("reviewed"),
    ),
    pendingStorageIds: v.optional(v.array(v.id("_storage"))),
    storageId: v.optional(v.id("_storage")),
    equipmentId: v.optional(v.id("equipment")),
    projectEquipmentId: v.optional(v.id("projectEquipment")),
    locationLabel: v.optional(v.string()),
    associationHistory: v.array(
      v.object({
        actor: v.string(),
        changedAt: v.number(),
        equipmentId: v.optional(v.id("equipment")),
        projectEquipmentId: v.optional(v.id("projectEquipment")),
        locationLabel: v.optional(v.string()),
      }),
    ),
    createdAt: v.number(),
    uploadedAt: v.optional(v.number()),
    reviewedAt: v.optional(v.number()),
    reviewedBy: v.optional(v.string()),
  })
    .index("by_visit", ["visitId"])
    .index("by_visit_and_client_upload", ["visitId", "clientUploadId"]),
  suggestions: defineTable({
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    equipmentId: v.id("equipment"),
    field: v.union(
      v.literal("equipmentTag"),
      v.literal("description"),
      v.literal("location"),
    ),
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
    idempotencyKey: v.string(),
    createdAt: v.number(),
  })
    .index("by_visit", ["visitId"])
    .index("by_visit_and_idempotency", ["visitId", "idempotencyKey"]),
  engineerDecisions: defineTable({
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    suggestionId: v.optional(v.id("suggestions")),
    equipmentId: v.id("equipment"),
    field: v.union(
      v.literal("equipmentTag"),
      v.literal("description"),
      v.literal("location"),
    ),
    action: v.union(
      v.literal("accept"),
      v.literal("change"),
      v.literal("reject"),
      v.literal("not_observed"),
      v.literal("confirm_missing"),
    ),
    resultingValue: v.optional(v.string()),
    revision: v.number(),
    fieldRevision: v.number(),
    actor: v.string(),
    decidedAt: v.number(),
    sourceEvidenceIds: v.array(v.id("evidence")),
    idempotencyKey: v.string(),
  })
    .index("by_suggestion", ["suggestionId"])
    .index("by_visit", ["visitId"])
    .index("by_firm_and_idempotency", ["firmId", "idempotencyKey"]),
  equipmentFieldStates: defineTable({
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    equipmentId: v.id("equipment"),
    field: v.union(
      v.literal("equipmentTag"),
      v.literal("description"),
      v.literal("location"),
    ),
    state: v.union(
      v.literal("observed"),
      v.literal("not_observed"),
      v.literal("confirmed_missing"),
    ),
    value: v.optional(v.string()),
    sourceEvidenceIds: v.array(v.id("evidence")),
    actor: v.string(),
    updatedAt: v.number(),
    revision: v.number(),
  })
    .index("by_visit", ["visitId"])
    .index("by_equipment_and_field", ["equipmentId", "field"]),
  // Project equipment a visit plans to check (INC-009). Visit rows stay the
  // visit's own; this only points at the project record.
  visitTargets: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    visitId: v.id("siteVisits"),
    projectEquipmentId: v.id("projectEquipment"),
    addedBy: v.string(),
    addedAt: v.number(),
  })
    .index("by_visit", ["visitId"])
    .index("by_visit_and_equipment", ["visitId", "projectEquipmentId"]),
  // Something seen on site that differs from, or adds to, the project record.
  // It never edits the record: it becomes a change proposal that a named
  // reviewer decides. Project and visit values are snapshotted when recorded.
  siteDiscrepancies: defineTable({
    firmId: v.id("firms"),
    projectId: v.id("projects"),
    visitId: v.id("siteVisits"),
    projectEquipmentId: v.optional(v.id("projectEquipment")),
    locationLabel: v.optional(v.string()),
    kind: v.union(v.literal("specification"), v.literal("register")),
    field: v.string(),
    observation: v.union(v.literal("observed"), v.literal("not_observed")),
    observedValue: v.optional(v.union(v.string(), v.number(), v.boolean())),
    valueType: v.optional(valueTypeValidator),
    unit: v.optional(v.string()),
    note: v.string(),
    evidenceIds: v.array(v.id("evidence")),
    snapshot: v.object({
      visitTitle: v.string(),
      projectValue: v.optional(v.union(v.string(), v.number(), v.boolean())),
      projectUnit: v.optional(v.string()),
      evidenceNames: v.array(v.string()),
    }),
    status: v.union(
      v.literal("unresolved"),
      v.literal("noted"),
      v.literal("open"),
      v.literal("proposed"),
      v.literal("dismissed"),
    ),
    proposalId: v.optional(v.id("projectChangeProposals")),
    dismissedReason: v.optional(v.string()),
    idempotencyKey: v.string(),
    recordedBy: v.string(),
    recordedByLabel: v.string(),
    recordedAt: v.number(),
  })
    .index("by_visit", ["visitId"])
    .index("by_visit_and_key", ["visitId", "idempotencyKey"])
    .index("by_equipment", ["projectEquipmentId"]),
  deliverablePackages: defineTable({
    firmId: v.id("firms"),
    visitId: v.id("siteVisits"),
    revision: v.number(),
    state: v.union(
      v.literal("draft"),
      v.literal("in_review"),
      v.literal("approved"),
      v.literal("published"),
    ),
    schedule: v.object({
      rows: v.array(
        v.object({
          equipmentId: v.id("equipment"),
          equipmentTag: v.optional(v.string()),
          description: v.optional(v.string()),
          location: v.optional(v.string()),
          sourceRowNumber: v.number(),
          sourceHeaders: v.array(v.string()),
          sourceValues: v.array(v.string()),
          sourceEvidenceIds: v.array(v.id("evidence")),
        }),
      ),
    }),
    report: v.object({
      assets: v.array(
        v.object({
          equipmentId: v.id("equipment"),
          equipmentTag: v.optional(v.string()),
          description: v.optional(v.string()),
          location: v.optional(v.string()),
          reconciliationStatus: v.union(
            v.literal("imported"),
            v.literal("reviewed"),
            v.literal("needs_review"),
          ),
          observations: v.array(
            v.object({
              field: v.union(
                v.literal("equipmentTag"),
                v.literal("description"),
                v.literal("location"),
              ),
              state: v.union(
                v.literal("observed"),
                v.literal("not_observed"),
                v.literal("confirmed_missing"),
              ),
              value: v.optional(v.string()),
              sourceEvidenceIds: v.array(v.id("evidence")),
            }),
          ),
          evidenceIds: v.array(v.id("evidence")),
        }),
      ),
      generalSiteComments: v.array(v.string()),
    }),
    idempotencyKey: v.string(),
    createdBy: v.string(),
    createdAt: v.number(),
    approvedBy: v.optional(v.string()),
    approvedAt: v.optional(v.number()),
    publishedAt: v.optional(v.number()),
    publishIdempotencyKey: v.optional(v.string()),
  })
    .index("by_visit_and_revision", ["visitId", "revision"])
    .index("by_visit_and_idempotency", ["visitId", "idempotencyKey"]),
});
