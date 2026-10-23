/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.{ts,js}");

async function setup() {
  const t = convexTest(schema, modules);
  const data = await t.run(async (ctx) => {
    const firmId = await ctx.db.insert("firms", {
      name: "Synthetic firm",
      ownerSubject: "owner",
      createdAt: 1,
    });
    const otherFirmId = await ctx.db.insert("firms", {
      name: "Other firm",
      ownerSubject: "other",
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
      title: "Synthetic visit",
      leadSubject: "lead",
      equipmentListState: "imported",
      createdAt: 1,
    });
    const equipmentId = await ctx.db.insert("equipment", {
      firmId,
      visitId,
      sourceRowNumber: 2,
      sourceHeaders: ["Tag", "Location", "Notes"],
      sourceValues: ["0007", "Roof", "Existing unit"],
      equipmentTag: "0007",
      description: "Air handler",
      location: "Roof",
      createdAt: 1,
    });
    const storageId = await ctx.storage.store(
      new Blob(["synthetic image"], { type: "image/jpeg" }),
    );
    const evidenceId = await ctx.db.insert("evidence", {
      firmId,
      visitId,
      clientUploadId: "photo-1",
      uploadedBy: "lead",
      sourceName: "ahu.jpg",
      contentType: "image/jpeg",
      size: 15,
      status: "reviewed",
      storageId,
      equipmentId,
      associationHistory: [],
      createdAt: 1,
      uploadedAt: 2,
      reviewedAt: 3,
      reviewedBy: "lead",
    });
    return { firmId, otherFirmId, visitId, equipmentId, evidenceId };
  });
  return {
    t,
    ...data,
    lead: t.withIdentity({ subject: "lead" }),
    peer: t.withIdentity({ subject: "peer" }),
    owner: t.withIdentity({ subject: "owner" }),
  };
}

test("creates one paired draft snapshot from reviewed visit data", async () => {
  const { lead, firmId, visitId, equipmentId, evidenceId } = await setup();
  const created = await lead.mutation(api.deliverables.createDraft, {
    firmId,
    visitId,
    expectedRevision: 0,
    idempotencyKey: "draft-1",
  });

  expect(created).toMatchObject({ revision: 1, state: "draft" });
  const draft = await lead.query(api.deliverables.getCurrent, {
    firmId,
    visitId,
  });
  expect(draft).toMatchObject({
    revision: 1,
    state: "draft",
    schedule: {
      rows: [
        expect.objectContaining({
          equipmentId,
          equipmentTag: "0007",
          sourceHeaders: ["Tag", "Location", "Notes"],
          sourceValues: ["0007", "Roof", "Existing unit"],
          sourceEvidenceIds: [evidenceId],
        }),
      ],
    },
    report: {
      assets: [
        expect.objectContaining({
          equipmentId,
          equipmentTag: "0007",
          location: "Roof",
          description: "Air handler",
          evidenceIds: [evidenceId],
        }),
      ],
      generalSiteComments: [],
    },
  });
});

test("draft creation is lead-only and rejects foreign visits", async () => {
  const { lead, peer, owner, firmId, otherFirmId, visitId } = await setup();
  const args = { firmId, visitId, expectedRevision: 0, idempotencyKey: "x" };
  await expect(
    peer.mutation(api.deliverables.createDraft, args),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    owner.mutation(api.deliverables.createDraft, args),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    lead.mutation(api.deliverables.createDraft, {
      ...args,
      firmId: otherFirmId,
    }),
  ).rejects.toThrow("FORBIDDEN");
});

test("draft retries are idempotent and stale edits conflict", async () => {
  const { lead, firmId, visitId } = await setup();
  const args = {
    firmId,
    visitId,
    expectedRevision: 0,
    idempotencyKey: "retry",
  };
  const first = await lead.mutation(api.deliverables.createDraft, args);
  await expect(
    lead.mutation(api.deliverables.createDraft, args),
  ).resolves.toEqual(first);
  await expect(
    lead.mutation(api.deliverables.createDraft, {
      ...args,
      expectedRevision: 2,
      idempotencyKey: "stale",
    }),
  ).rejects.toThrow("CONFLICT");
});

test("paired publication requires lead approval of the current reviewed draft", async () => {
  const { lead, owner, firmId, visitId } = await setup();
  const draft = await lead.mutation(api.deliverables.createDraft, {
    firmId,
    visitId,
    expectedRevision: 0,
    idempotencyKey: "draft-publish",
  });
  await expect(
    lead.mutation(api.deliverables.publish, {
      firmId,
      visitId,
      packageId: draft.packageId,
      expectedRevision: draft.revision,
      idempotencyKey: "publish-too-early",
    }),
  ).rejects.toThrow("INVALID_TRANSITION");

  await lead.mutation(api.deliverables.submitForReview, {
    firmId,
    visitId,
    packageId: draft.packageId,
    expectedRevision: draft.revision,
  });
  await expect(
    owner.mutation(api.deliverables.approve, {
      firmId,
      visitId,
      packageId: draft.packageId,
      expectedRevision: draft.revision,
    }),
  ).rejects.toThrow("FORBIDDEN");
  await lead.mutation(api.deliverables.approve, {
    firmId,
    visitId,
    packageId: draft.packageId,
    expectedRevision: draft.revision,
  });
  const published = await lead.mutation(api.deliverables.publish, {
    firmId,
    visitId,
    packageId: draft.packageId,
    expectedRevision: draft.revision,
    idempotencyKey: "publish-1",
  });
  await expect(
    lead.mutation(api.deliverables.publish, {
      firmId,
      visitId,
      packageId: draft.packageId,
      expectedRevision: draft.revision,
      idempotencyKey: "publish-1",
    }),
  ).resolves.toEqual(published);
  await expect(
    lead.mutation(api.deliverables.submitForReview, {
      firmId,
      visitId,
      packageId: draft.packageId,
      expectedRevision: draft.revision,
    }),
  ).rejects.toThrow("INVALID_TRANSITION");
  await expect(
    lead.query(api.deliverables.getCurrent, { firmId, visitId }),
  ).resolves.toMatchObject({
    state: "published",
    revision: draft.revision,
    approvedBy: "lead",
  });
});
