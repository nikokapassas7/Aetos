/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api, internal } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.{ts,js}");

async function setup() {
  const t = convexTest(schema, modules);
  const records = await t.run(async (ctx) => {
    const firmId = await ctx.db.insert("firms", {
      name: "Synthetic firm",
      ownerSubject: "owner",
      createdAt: 1,
    });
    const otherFirmId = await ctx.db.insert("firms", {
      name: "Other synthetic firm",
      ownerSubject: "other-owner",
      createdAt: 1,
    });
    for (const [subject, role] of [
      ["lead", "engineer"],
      ["peer", "engineer"],
      ["owner", "owner"],
    ] as const) {
      await ctx.db.insert("memberships", {
        firmId,
        subject,
        role,
        status: "active",
        createdAt: 1,
      });
    }
    await ctx.db.insert("memberships", {
      firmId: otherFirmId,
      subject: "lead",
      role: "engineer",
      status: "active",
      createdAt: 1,
    });
    const projectId = await ctx.db.insert("projects", {
      firmId,
      name: "Synthetic project",
      siteName: "Synthetic site",
      createdBy: "lead",
      createdAt: 1,
    });
    const visitId = await ctx.db.insert("siteVisits", {
      firmId,
      projectId,
      title: "Synthetic survey",
      leadSubject: "lead",
      equipmentListState: "imported",
      createdAt: 1,
    });
    const equipmentId = await ctx.db.insert("equipment", {
      firmId,
      visitId,
      sourceRowNumber: 2,
      sourceHeaders: ["Tag", "Description"],
      sourceValues: ["AHU-1", "Air handler"],
      equipmentTag: "AHU-1",
      description: "Air handler",
      createdAt: 1,
    });
    const storageId = await ctx.storage.store(
      new Blob(["synthetic source"], { type: "image/jpeg" }),
    );
    const evidenceId = await ctx.db.insert("evidence", {
      firmId,
      visitId,
      clientUploadId: "synthetic-source",
      uploadedBy: "lead",
      sourceName: "synthetic-source.jpg",
      contentType: "image/jpeg",
      size: 16,
      status: "uploaded",
      storageId,
      pendingStorageIds: [],
      associationHistory: [],
      createdAt: 1,
      uploadedAt: 2,
    });
    return { firmId, otherFirmId, visitId, equipmentId, evidenceId };
  });
  return {
    t,
    ...records,
    lead: t.withIdentity({ subject: "lead" }),
    peer: t.withIdentity({ subject: "peer" }),
    owner: t.withIdentity({ subject: "owner" }),
  };
}

async function createSuggestion(
  t: Awaited<ReturnType<typeof setup>>["t"],
  args: {
    firmId: Awaited<ReturnType<typeof setup>>["firmId"];
    visitId: Awaited<ReturnType<typeof setup>>["visitId"];
    equipmentId: Awaited<ReturnType<typeof setup>>["equipmentId"];
    evidenceId: Awaited<ReturnType<typeof setup>>["evidenceId"];
    idempotencyKey?: string;
  },
) {
  return await t.mutation(internal.suggestions.createSyntheticOrProcessed, {
    firmId: args.firmId,
    visitId: args.visitId,
    equipmentId: args.equipmentId,
    sourceEvidenceIds: [args.evidenceId],
    field: "description",
    proposedValue: "Synthetic proposed air handler",
    idempotencyKey: args.idempotencyKey ?? "suggestion-1",
  });
}

test("only the lead engineer can list visit suggestions and decisions", async () => {
  const {
    t,
    lead,
    peer,
    owner,
    firmId,
    otherFirmId,
    visitId,
    evidenceId,
    equipmentId,
  } = await setup();
  await createSuggestion(t, { firmId, visitId, evidenceId, equipmentId });

  await expect(
    lead.query(api.suggestions.listForVisit, { firmId, visitId }),
  ).resolves.toMatchObject([
    expect.objectContaining({
      status: "unconfirmed",
      sourceEvidenceIds: [evidenceId],
      proposedValue: "Synthetic proposed air handler",
    }),
  ]);
  await expect(
    peer.query(api.suggestions.listForVisit, { firmId, visitId }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    owner.query(api.suggestions.listForVisit, { firmId, visitId }),
  ).resolves.toHaveLength(1);
  await expect(
    lead.query(api.suggestions.listForVisit, { firmId: otherFirmId, visitId }),
  ).rejects.toThrow("FORBIDDEN");
});

test("accept, change, reject, retries, and stale revisions preserve decision history", async () => {
  const { t, lead, firmId, visitId, equipmentId, evidenceId } = await setup();
  const suggestionId = await createSuggestion(t, {
    firmId,
    visitId,
    equipmentId,
    evidenceId,
  });

  const accepted = await lead.mutation(api.suggestions.decide, {
    firmId,
    suggestionId,
    expectedRevision: 0,
    expectedFieldRevision: 0,
    idempotencyKey: "decision-accept",
    action: "accept",
  });
  await expect(
    lead.mutation(api.suggestions.decide, {
      firmId,
      suggestionId,
      expectedRevision: 0,
      expectedFieldRevision: 0,
      idempotencyKey: "decision-accept",
      action: "accept",
    }),
  ).resolves.toEqual(accepted);
  await expect(
    lead.mutation(api.suggestions.decide, {
      firmId,
      suggestionId,
      expectedRevision: 0,
      expectedFieldRevision: 1,
      idempotencyKey: "stale-replay",
      action: "reject",
    }),
  ).rejects.toThrow("CONFLICT");

  const changed = await lead.mutation(api.suggestions.decide, {
    firmId,
    suggestionId,
    expectedRevision: 1,
    expectedFieldRevision: 1,
    idempotencyKey: "decision-change",
    action: "change",
    resultingValue: "Corrected air handler",
  });
  await lead.mutation(api.suggestions.decide, {
    firmId,
    suggestionId,
    expectedRevision: 2,
    expectedFieldRevision: 2,
    idempotencyKey: "decision-reject",
    action: "reject",
  });

  const listed = await lead.query(api.suggestions.listForVisit, {
    firmId,
    visitId,
  });
  expect(listed[0]).toMatchObject({ status: "rejected", revision: 3 });
  expect(listed[0].decisions).toHaveLength(3);
  expect(listed[0].decisions.map((item) => item.actor)).toEqual([
    "lead",
    "lead",
    "lead",
  ]);
  expect(listed[0].decisions.map((item) => item.sourceEvidenceIds)).toEqual([
    [evidenceId],
    [evidenceId],
    [evidenceId],
  ]);
  expect(listed[0].decisions[1].resultingValue).toBe("Corrected air handler");
  await expect(
    t.run((ctx) =>
      ctx.db
        .query("equipmentFieldStates")
        .withIndex("by_equipment_and_field", (q) =>
          q.eq("equipmentId", equipmentId).eq("field", "description"),
        )
        .unique(),
    ),
  ).resolves.toMatchObject({ value: "Corrected air handler", revision: 2 });
});

test("Not Observed and Confirmed Missing are separate explicit engineer decisions", async () => {
  const { t, lead, firmId, equipmentId, visitId } = await setup();
  await lead.mutation(api.suggestions.setObservationState, {
    firmId,
    visitId,
    equipmentId,
    field: "location",
    state: "not_observed",
    expectedRevision: 0,
    idempotencyKey: "location-not-observed",
  });
  await lead.mutation(api.suggestions.setObservationState, {
    firmId,
    visitId,
    equipmentId,
    field: "location",
    state: "confirmed_missing",
    expectedRevision: 1,
    idempotencyKey: "location-confirmed-missing",
  });

  await expect(
    lead.query(api.suggestions.getFieldStates, { firmId, visitId }),
  ).resolves.toMatchObject([
    expect.objectContaining({
      field: "location",
      state: "confirmed_missing",
      revision: 2,
    }),
  ]);
  const decisions = await t.run((ctx) =>
    ctx.db
      .query("engineerDecisions")
      .withIndex("by_visit", (q) => q.eq("visitId", visitId))
      .collect(),
  );
  expect(decisions.map((decision) => decision.action)).toEqual([
    "not_observed",
    "confirm_missing",
  ]);
  await expect(
    lead.mutation(api.suggestions.setObservationState, {
      firmId,
      visitId,
      equipmentId,
      field: "location",
      state: "not_observed",
      expectedRevision: 0,
      idempotencyKey: "stale-observation",
    }),
  ).rejects.toThrow("CONFLICT");
});

test("suggestions require uploaded same-visit source evidence", async () => {
  const { t, firmId, otherFirmId, visitId, equipmentId } = await setup();
  await expect(
    t.mutation(internal.suggestions.createSyntheticOrProcessed, {
      firmId,
      visitId,
      equipmentId,
      sourceEvidenceIds: [],
      field: "description",
      proposedValue: "Synthetic proposal",
      idempotencyKey: "foreign-firm",
    }),
  ).rejects.toThrow("SOURCE_EVIDENCE_REQUIRED");
  const foreign = await t.run(async (ctx) => {
    const projectId = await ctx.db.insert("projects", {
      firmId: otherFirmId,
      name: "Other synthetic project",
      siteName: "Other synthetic site",
      createdBy: "lead",
      createdAt: 1,
    });
    const foreignVisitId = await ctx.db.insert("siteVisits", {
      firmId: otherFirmId,
      projectId,
      title: "Other survey",
      leadSubject: "lead",
      equipmentListState: "imported",
      createdAt: 1,
    });
    const storageId = await ctx.storage.store(
      new Blob(["foreign source"], { type: "image/jpeg" }),
    );
    const foreignEvidenceId = await ctx.db.insert("evidence", {
      firmId: otherFirmId,
      visitId: foreignVisitId,
      clientUploadId: "foreign-source",
      uploadedBy: "lead",
      sourceName: "foreign.jpg",
      contentType: "image/jpeg",
      size: 14,
      status: "uploaded",
      storageId,
      pendingStorageIds: [],
      associationHistory: [],
      createdAt: 1,
      uploadedAt: 2,
    });
    return { foreignVisitId, foreignEvidenceId };
  });
  await expect(
    t.mutation(internal.suggestions.createSyntheticOrProcessed, {
      firmId,
      visitId,
      equipmentId,
      sourceEvidenceIds: [foreign.foreignEvidenceId],
      field: "description",
      proposedValue: "Synthetic proposal",
      idempotencyKey: "foreign-evidence",
    }),
  ).rejects.toThrow("SOURCE_EVIDENCE_NOT_FOUND");
  await expect(
    t.mutation(internal.suggestions.createSyntheticOrProcessed, {
      firmId: otherFirmId,
      visitId,
      equipmentId,
      sourceEvidenceIds: [],
      field: "description",
      proposedValue: "Synthetic proposal",
      idempotencyKey: "cross-firm-visit",
    }),
  ).rejects.toThrow("VISIT_NOT_FOUND");
});
