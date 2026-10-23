"use client";

import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import { useAuth, UserButton } from "@clerk/nextjs";
import Image from "next/image";
import { useEffect, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { api } from "../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

export function EvidenceReview({ visitId }: { visitId: string }) {
  return (
    <>
      <AuthLoading>
        <main className="min-h-screen p-8">
          <p role="status">Connecting your account…</p>
        </main>
      </AuthLoading>
      <Unauthenticated>
        <main className="min-h-screen p-8">
          <h1 className="text-2xl font-semibold">Sign in to review evidence</h1>
          <Link
            className="mt-4 inline-block text-primary underline"
            href="/sign-in"
          >
            Sign in
          </Link>
        </main>
      </Unauthenticated>
      <Authenticated>
        <EvidenceContent visitId={visitId as Id<"siteVisits">} />
      </Authenticated>
    </>
  );
}

function EvidenceContent({ visitId }: { visitId: Id<"siteVisits"> }) {
  const { getToken } = useAuth();
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const visit = useQuery(
    api.preparation.getVisit,
    workspace ? { firmId: workspace.firmId, visitId } : "skip",
  );
  const evidence = useQuery(
    api.evidence.listForVisit,
    workspace ? { firmId: workspace.firmId, visitId } : "skip",
  );
  const beginUpload = useMutation(api.evidence.beginUpload);
  const recordPendingUpload = useMutation(api.evidence.recordPendingUpload);
  const finalizeUpload = useMutation(api.evidence.finalizeUpload);
  const setAssociation = useMutation(api.evidence.setAssociation);
  const markReviewed = useMutation(api.evidence.markReviewed);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Id<"evidence"> | null>(null);
  const [associationEquipment, setAssociationEquipment] = useState("");
  const [associationLocation, setAssociationLocation] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [finalizationRetry, setFinalizationRetry] = useState<{
    evidenceId: Id<"evidence">;
    storageId: Id<"_storage">;
    fileName: string;
  } | null>(null);

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  async function upload(
    event: ChangeEvent<HTMLInputElement>,
    retry?: { evidenceId: Id<"evidence">; clientUploadId: string },
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setMessage(null);
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setMessage("Choose a JPEG, PNG, WebP, or PDF file.");
      return;
    }
    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      setMessage("Choose a non-empty file no larger than 20 MiB.");
      return;
    }
    if (!workspace) return;
    setSaving(true);
    const clientUploadId = retry?.clientUploadId ?? crypto.randomUUID();
    try {
      const begun = await beginUpload({
        firmId: workspace.firmId,
        visitId,
        clientUploadId,
        sourceName: file.name,
        contentType: file.type,
        size: file.size,
      });
      if (!begun.uploadUrl) throw new Error("Upload already exists");
      const uploaded = await fetch(begun.uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!uploaded.ok) throw new Error("Transfer failed");
      const { storageId } = (await uploaded.json()) as {
        storageId: Id<"_storage">;
      };
      const evidenceId = retry?.evidenceId ?? begun.evidenceId;
      await recordPendingUpload({
        firmId: workspace.firmId,
        evidenceId,
        storageId,
      });
      try {
        await finalizeUpload({
          firmId: workspace.firmId,
          evidenceId,
          storageId,
        });
        setFinalizationRetry(null);
      } catch (error) {
        setFinalizationRetry({ evidenceId, storageId, fileName: file.name });
        throw error;
      }
      setMessage(
        `${file.name} is stored and attached to this visit. It has not been processed or reviewed yet.`,
      );
      setSelected(retry?.evidenceId ?? begun.evidenceId);
    } catch {
      setMessage(
        "The file was not confirmed as stored. Check the list before retrying; an incomplete upload remains pending.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function retryFinalization() {
    if (!workspace || !finalizationRetry) return;
    setSaving(true);
    try {
      await finalizeUpload({
        firmId: workspace.firmId,
        evidenceId: finalizationRetry.evidenceId,
        storageId: finalizationRetry.storageId,
      });
      setMessage(
        `${finalizationRetry.fileName} is stored and attached to this visit.`,
      );
      setSelected(finalizationRetry.evidenceId);
      setFinalizationRetry(null);
    } catch {
      setMessage(
        "Storage confirmation is still pending. Retry again after checking the connection.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function previewFile(evidenceId: Id<"evidence">) {
    if (!process.env.NEXT_PUBLIC_CONVEX_URL) return;
    setMessage(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("Sign in required");
      const siteUrl = process.env.NEXT_PUBLIC_CONVEX_URL.replace(
        ".convex.cloud",
        ".convex.site",
      );
      const response = await fetch(
        `${siteUrl}/evidence-download?evidenceId=${encodeURIComponent(evidenceId)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!response.ok) throw new Error("Download denied");
      const nextUrl = URL.createObjectURL(await response.blob());
      setPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return nextUrl;
      });
      setSelected(evidenceId);
    } catch {
      setMessage(
        "Evidence preview is unavailable. Your access may have changed; refresh and try again.",
      );
    }
  }

  async function saveAssociation(evidenceId: Id<"evidence">) {
    if (!workspace) return;
    setSaving(true);
    try {
      await setAssociation({
        firmId: workspace.firmId,
        evidenceId,
        ...(associationEquipment
          ? { equipmentId: associationEquipment as Id<"equipment"> }
          : {}),
        ...(associationLocation.trim()
          ? { locationLabel: associationLocation.trim() }
          : {}),
      });
      setMessage("Evidence association saved.");
    } catch {
      setMessage(
        "The association was not saved. Check the selected equipment and try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between border-b border-border pb-5">
          <div>
            <Link className="text-sm font-semibold text-primary" href="/">
              Aetos Flow
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">
              Evidence review · Web upload
            </p>
          </div>
          <UserButton />
        </header>
        <p className="mt-8">
          <Link
            className="text-sm text-primary underline"
            href={`/visits/${visitId}/prepare`}
          >
            ← Visit preparation
          </Link>
        </p>
        {visit === undefined ? (
          <p className="mt-8" role="status">
            Loading visit…
          </p>
        ) : visit === null ? (
          <h1 className="mt-8 text-2xl font-semibold">Visit not available</h1>
        ) : (
          <>
            <section className="mt-8">
              <p className="text-sm text-muted-foreground">
                {visit.project?.name} · {visit.project?.siteName}
              </p>
              <h1 className="mt-1 text-3xl font-semibold">Evidence review</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                Upload existing JPEG, PNG, WebP, or PDF files up to 20 MiB
                (about 21 MB). This web workflow does not provide mobile
                capture, offline saving, or AI processing.
              </p>
              <p className="mt-4">
                <Link
                  className="text-sm font-medium text-primary underline"
                  href={`/visits/${visitId}/review/suggestions`}
                >
                  Review equipment suggestions
                </Link>
              </p>
            </section>
            <section className="mt-6 rounded-xl border border-border bg-card p-5">
              <label className="block space-y-2 text-sm font-medium">
                Upload an existing evidence file
                <input
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="block w-full text-sm"
                  disabled={saving}
                  onChange={upload}
                  type="file"
                />
              </label>
              {message ? (
                <p className="mt-4 text-sm" role="status">
                  {message}
                </p>
              ) : null}
              {finalizationRetry ? (
                <Button
                  className="mt-3"
                  disabled={saving}
                  onClick={() => void retryFinalization()}
                  type="button"
                  variant="outline"
                >
                  Retry storage confirmation for {finalizationRetry.fileName}
                </Button>
              ) : null}
              {saving ? (
                <p className="mt-3 text-sm text-muted-foreground" role="status">
                  Uploading and confirming storage…
                </p>
              ) : null}
            </section>
            <section className="mt-8 rounded-xl border border-border bg-card p-5">
              <div className="flex justify-between gap-3">
                <h2 className="text-xl font-semibold">
                  Evidence for this visit
                </h2>
                <span className="text-sm text-muted-foreground">
                  {evidence?.length ?? 0} files
                </span>
              </div>
              {evidence === undefined ? (
                <p className="mt-4" role="status">
                  Loading evidence…
                </p>
              ) : evidence.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  No evidence files yet.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {evidence.map((item) => (
                    <article
                      className="rounded-lg border border-border p-4"
                      id={`evidence-${item._id}`}
                      key={item._id}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-medium">{item.sourceName}</h3>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {(item.size / 1024 / 1024).toFixed(2)} MiB ·{" "}
                            {item.contentType} ·{" "}
                            {new Date(item.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <span className="rounded-full bg-secondary px-3 py-1 text-xs">
                          {item.status === "pending"
                            ? "Upload pending"
                            : item.status === "uploaded"
                              ? "Stored · not processed or reviewed"
                              : "Reviewed by engineer"}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Association:{" "}
                        {item.equipmentId
                          ? (visit.equipment.find(
                              (e) => e._id === item.equipmentId,
                            )?.equipmentTag ?? "Equipment")
                          : item.locationLabel
                            ? `Location: ${item.locationLabel}`
                            : "Unmatched"}
                      </p>
                      {item.status !== "pending" ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            onClick={() => void previewFile(item._id)}
                            type="button"
                            variant="outline"
                          >
                            Preview file
                          </Button>
                          {item.status !== "reviewed" ? (
                            <Button
                              onClick={() =>
                                void markReviewed({
                                  firmId: workspace!.firmId,
                                  evidenceId: item._id,
                                })
                              }
                              type="button"
                              variant="outline"
                            >
                              Mark reviewed
                            </Button>
                          ) : null}
                          <label
                            className="sr-only"
                            htmlFor={`equipment-${item._id}`}
                          >
                            Associate {item.sourceName} with equipment
                          </label>
                          <select
                            className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                            id={`equipment-${item._id}`}
                            onChange={(event) => {
                              setSelected(item._id);
                              setAssociationEquipment(event.target.value);
                            }}
                            value={
                              selected === item._id
                                ? associationEquipment
                                : (item.equipmentId ?? "")
                            }
                          >
                            <option value="">Unmatched</option>
                            {visit.equipment.map((eq) => (
                              <option key={eq._id} value={eq._id}>
                                {eq.equipmentTag ??
                                  eq.description ??
                                  "Equipment"}
                                {eq.location ? ` · ${eq.location}` : ""}
                              </option>
                            ))}
                          </select>
                          <input
                            aria-label={`Location for ${item.sourceName}`}
                            className="h-10 min-w-48 rounded-lg border border-input bg-background px-3 text-sm"
                            onChange={(event) => {
                              setSelected(item._id);
                              setAssociationLocation(event.target.value);
                            }}
                            placeholder="Optional location"
                            value={
                              selected === item._id
                                ? associationLocation
                                : (item.locationLabel ?? "")
                            }
                          />
                          <Button
                            disabled={saving}
                            onClick={() => void saveAssociation(item._id)}
                            type="button"
                            variant="outline"
                          >
                            Save association
                          </Button>
                        </div>
                      ) : (
                        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-amber-700">
                          <span>
                            Transfer incomplete. This file is not confirmed as
                            stored.
                          </span>
                          <label className="cursor-pointer underline">
                            Retry with the same file
                            <input
                              accept="image/jpeg,image/png,image/webp,application/pdf"
                              className="sr-only"
                              disabled={saving}
                              onChange={(event) =>
                                void upload(event, {
                                  evidenceId: item._id,
                                  clientUploadId: item.clientUploadId,
                                })
                              }
                              type="file"
                            />
                          </label>
                          {(item.pendingStorageIds ?? []).map((storageId) => (
                            <Button
                              disabled={saving}
                              key={storageId}
                              onClick={async () => {
                                if (!workspace) return;
                                setSaving(true);
                                try {
                                  await finalizeUpload({
                                    firmId: workspace.firmId,
                                    evidenceId: item._id,
                                    storageId,
                                  });
                                  setMessage(
                                    `${item.sourceName} is stored and attached to this visit.`,
                                  );
                                } catch {
                                  setMessage(
                                    "Storage confirmation failed. The pending upload is preserved for another retry.",
                                  );
                                } finally {
                                  setSaving(false);
                                }
                              }}
                              type="button"
                              variant="outline"
                            >
                              Confirm saved upload
                            </Button>
                          ))}
                        </div>
                      )}
                      {selected === item._id && previewUrl ? (
                        <div className="mt-4 rounded-lg border border-border p-3">
                          {item.contentType === "application/pdf" ? (
                            <a
                              className="text-primary underline"
                              href={previewUrl}
                              rel="noreferrer"
                              target="_blank"
                            >
                              Open PDF preview
                            </a>
                          ) : (
                            <Image
                              alt={`Evidence: ${item.sourceName}`}
                              className="max-h-[32rem] max-w-full object-contain"
                              height={900}
                              unoptimized
                              src={previewUrl}
                              width={1200}
                            />
                          )}
                        </div>
                      ) : null}
                      <details className="mt-3">
                        <summary className="cursor-pointer text-xs text-muted-foreground">
                          Association history ({item.associationHistory.length})
                        </summary>
                        <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                          {item.associationHistory.map((change, index) => (
                            <li key={`${item._id}-${index}`}>
                              {new Date(change.changedAt).toLocaleString()} ·{" "}
                              {change.actor} ·{" "}
                              {change.equipmentId
                                ? "Equipment association"
                                : change.locationLabel
                                  ? `Location: ${change.locationLabel}`
                                  : "Left unmatched"}
                            </li>
                          ))}
                        </ul>
                      </details>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
