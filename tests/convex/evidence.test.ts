/// <reference types="vite/client" />

import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api, internal } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.{ts,js}");

async function setup() {
  const t = convexTest(schema, modules);
  const { firmId, otherFirmId, visitId, equipmentId } = await t.run(
    async (ctx) => {
      const firmId = await ctx.db.insert("firms", {
        name: "Synthetic",
        ownerSubject: "owner",
        createdAt: 1,
      });
      const otherFirmId = await ctx.db.insert("firms", {
        name: "Other",
        ownerSubject: "other",
        createdAt: 1,
      });
      for (const [subject, role] of [
        ["owner", "owner"],
        ["lead", "engineer"],
        ["peer", "engineer"],
        ["admin", "admin"],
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
        name: "Project",
        siteName: "Site",
        createdBy: "lead",
        createdAt: 1,
      });
      const visitId = await ctx.db.insert("siteVisits", {
        firmId,
        projectId,
        title: "Survey",
        leadSubject: "lead",
        equipmentListState: "awaiting_import",
        createdAt: 1,
      });
      const equipmentId = await ctx.db.insert("equipment", {
        firmId,
        visitId,
        sourceRowNumber: 2,
        sourceHeaders: ["Tag"],
        sourceValues: ["AHU-1"],
        equipmentTag: "AHU-1",
        createdAt: 1,
      });
      return { firmId, otherFirmId, visitId, equipmentId };
    },
  );
  return {
    t,
    firmId,
    otherFirmId,
    visitId,
    equipmentId,
    lead: t.withIdentity({ subject: "lead" }),
    peer: t.withIdentity({ subject: "peer" }),
    admin: t.withIdentity({ subject: "admin" }),
  };
}

test("validates type and size before creating pending evidence", async () => {
  const { lead, firmId, visitId } = await setup();
  const base = {
    firmId,
    visitId,
    clientUploadId: "capture-1",
    sourceName: "unit.jpg",
  };
  await expect(
    lead.mutation(api.evidence.beginUpload, {
      ...base,
      contentType: "text/html",
      size: 10,
    }),
  ).rejects.toThrow("UNSUPPORTED_FILE_TYPE");
  await expect(
    lead.mutation(api.evidence.beginUpload, {
      ...base,
      contentType: "image/jpeg",
      size: 0,
    }),
  ).rejects.toThrow("INVALID_FILE_SIZE");
  await expect(
    lead.mutation(api.evidence.beginUpload, {
      ...base,
      contentType: "image/jpeg",
      size: 20 * 1024 * 1024 + 1,
    }),
  ).rejects.toThrow("INVALID_FILE_SIZE");
});

test("only the assigned engineer and firm administrators can list visit evidence", async () => {
  const { t, lead, peer, admin, firmId, otherFirmId, visitId } = await setup();
  await t.run(async (ctx) => {
    await ctx.db.insert("evidence", {
      firmId,
      visitId,
      clientUploadId: "synthetic",
      uploadedBy: "lead",
      sourceName: "unit.jpg",
      contentType: "image/jpeg",
      size: 10,
      status: "pending",
      pendingStorageIds: [],
      associationHistory: [],
      createdAt: 1,
    });
  });
  await expect(
    lead.query(api.evidence.listForVisit, { firmId, visitId }),
  ).resolves.toHaveLength(1);
  await expect(
    admin.query(api.evidence.listForVisit, { firmId, visitId }),
  ).resolves.toHaveLength(1);
  await expect(
    peer.query(api.evidence.listForVisit, { firmId, visitId }),
  ).rejects.toThrow("FORBIDDEN");
  await expect(
    lead.query(api.evidence.listForVisit, { firmId: otherFirmId, visitId }),
  ).rejects.toThrow("FORBIDDEN");
});

test("association is visit-scoped and records each explicit change", async () => {
  const { t, lead, firmId, visitId, equipmentId } = await setup();
  const evidenceId = await t.run(
    async (ctx) =>
      await ctx.db.insert("evidence", {
        firmId,
        visitId,
        clientUploadId: "synthetic",
        uploadedBy: "lead",
        sourceName: "unit.jpg",
        contentType: "image/jpeg",
        size: 10,
        status: "uploaded",
        pendingStorageIds: [],
        storageId: await ctx.storage.store(
          new Blob(["synthetic"], { type: "image/jpeg" }),
        ),
        associationHistory: [],
        createdAt: 1,
        uploadedAt: 2,
      }),
  );
  await lead.mutation(api.evidence.setAssociation, {
    firmId,
    evidenceId,
    equipmentId,
  });
  await lead.mutation(api.evidence.setAssociation, {
    firmId,
    evidenceId,
    locationLabel: "Roof",
  });
  const [saved] = await lead.query(api.evidence.listForVisit, {
    firmId,
    visitId,
  });
  expect(saved).toMatchObject({
    locationLabel: "Roof",
    associationHistory: [
      expect.objectContaining({ equipmentId }),
      expect.objectContaining({ locationLabel: "Roof" }),
    ],
  });
  expect(saved).not.toHaveProperty("equipmentId");
});

test("download authorization requires an active assigned member and finalized file", async () => {
  const { t, firmId, visitId, equipmentId } = await setup();
  const evidenceId = await t.run(async (ctx) => {
    const storageId = await ctx.storage.store(
      new Blob(["synthetic"], { type: "image/jpeg" }),
    );
    return await ctx.db.insert("evidence", {
      firmId,
      visitId,
      clientUploadId: "download-test",
      uploadedBy: "lead",
      sourceName: "synthetic.jpg",
      contentType: "image/jpeg",
      size: 9,
      status: "uploaded",
      pendingStorageIds: [],
      storageId,
      equipmentId,
      associationHistory: [],
      createdAt: 1,
      uploadedAt: 2,
    });
  });
  await expect(
    t.query(internal.evidence.authorizeDownload, {
      evidenceId,
      subject: "lead",
    }),
  ).resolves.toMatchObject({ sourceName: "synthetic.jpg" });
  await expect(
    t.query(internal.evidence.authorizeDownload, {
      evidenceId,
      subject: "peer",
    }),
  ).resolves.toBeNull();
  await expect(
    t.query(internal.evidence.authorizeDownload, {
      evidenceId,
      subject: "missing",
    }),
  ).resolves.toBeNull();
  await t.run(async (ctx) => {
    const membership = await ctx.db
      .query("memberships")
      .withIndex("by_firm_and_subject", (q) =>
        q.eq("firmId", firmId).eq("subject", "lead"),
      )
      .unique();
    await ctx.db.patch(membership!._id, { status: "inactive" });
  });
  await expect(
    t.query(internal.evidence.authorizeDownload, {
      evidenceId,
      subject: "lead",
    }),
  ).resolves.toBeNull();
});

test("registered uploads remain pending until finalization and finalize idempotently", async () => {
  const { t, lead, firmId, visitId } = await setup();
  const { evidenceId, storageId } = await t.run(async (ctx) => {
    const storageId = await ctx.storage.store(
      new Blob(["photo"], { type: "image/jpeg" }),
    );
    const evidenceId = await ctx.db.insert("evidence", {
      firmId,
      visitId,
      clientUploadId: "retry-safe",
      uploadedBy: "lead",
      sourceName: "synthetic.jpg",
      contentType: "image/jpeg",
      size: 5,
      status: "pending",
      pendingStorageIds: [],
      associationHistory: [],
      createdAt: 1,
    });
    return { evidenceId, storageId };
  });
  await lead.mutation(api.evidence.recordPendingUpload, {
    firmId,
    evidenceId,
    storageId,
  });
  await expect(
    lead.query(api.evidence.listForVisit, { firmId, visitId }),
  ).resolves.toMatchObject([
    expect.objectContaining({
      status: "pending",
      pendingStorageIds: [storageId],
    }),
  ]);
  await lead.mutation(api.evidence.finalizeUpload, {
    firmId,
    evidenceId,
    storageId,
  });
  await lead.mutation(api.evidence.finalizeUpload, {
    firmId,
    evidenceId,
    storageId,
  });
  await expect(
    lead.query(api.evidence.listForVisit, { firmId, visitId }),
  ).resolves.toMatchObject([
    expect.objectContaining({
      status: "uploaded",
      storageId,
      pendingStorageIds: [],
    }),
  ]);
});

test("orphan cleanup removes only stale uploads matching abandoned evidence intents", async () => {
  const { t, firmId, visitId } = await setup();
  const { orphanId, referencedId, unmatchedId, cleanupAsOf } = await t.run(
    async (ctx) => {
      const orphanId = await ctx.storage.store(
        new Blob(["orphan"], { type: "image/jpeg" }),
      );
      const referencedId = await ctx.storage.store(
        new Blob(["kept"], { type: "image/jpeg" }),
      );
      const unmatchedId = await ctx.storage.store(
        new Blob(["other"], { type: "image/jpeg" }),
      );
      const orphanMetadata = await ctx.db.system.get("_storage", orphanId);
      const intentCreatedAt = orphanMetadata!._creationTime - 5 * 60 * 1000;
      await ctx.db.insert("evidence", {
        firmId,
        visitId,
        clientUploadId: "abandoned-intent",
        uploadedBy: "lead",
        sourceName: "orphan.jpg",
        contentType: "image/jpeg",
        size: 6,
        status: "pending",
        pendingStorageIds: [],
        associationHistory: [],
        createdAt: intentCreatedAt,
      });
      await ctx.db.insert("evidence", {
        firmId,
        visitId,
        clientUploadId: "registered-pending",
        uploadedBy: "lead",
        sourceName: "kept.jpg",
        contentType: "image/jpeg",
        size: 4,
        status: "pending",
        pendingStorageIds: [referencedId],
        associationHistory: [],
        createdAt: intentCreatedAt,
      });
      await ctx.db.insert("evidence", {
        firmId,
        visitId,
        clientUploadId: "unmatched-file",
        uploadedBy: "lead",
        sourceName: "different.jpg",
        contentType: "image/jpeg",
        size: 20,
        status: "pending",
        pendingStorageIds: [],
        associationHistory: [],
        createdAt: intentCreatedAt,
      });
      return {
        orphanId,
        referencedId,
        unmatchedId,
        cleanupAsOf: orphanMetadata!._creationTime + 2 * 24 * 60 * 60 * 1000,
      };
    },
  );

  const cleanupResult = await t.mutation(
    internal.evidence.cleanupOrphanedUploads,
    {
      asOf: cleanupAsOf,
    },
  );
  expect(cleanupResult.deleted).toBe(1);

  await expect(
    t.run(async (ctx) => (await ctx.storage.get(orphanId)) !== null),
  ).resolves.toBe(false);
  await expect(
    t.run(async (ctx) => (await ctx.storage.get(referencedId)) !== null),
  ).resolves.toBe(true);
  await expect(
    t.run(async (ctx) => (await ctx.storage.get(unmatchedId)) !== null),
  ).resolves.toBe(true);
});
