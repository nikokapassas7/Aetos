"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import {
  ArrowLeft,
  Check,
  Download,
  FileText,
  MessageSquare,
  Paperclip,
  Undo2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../../../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/modal";
import {
  CONFIRM_HOLD_MS,
  collapseAway,
  morphHeight,
} from "@/components/ui/motion";
import { Panel, Pill, formatDay, localToday } from "@/components/ui/panel";
import { cn } from "@/lib/utils";
import { ProjectPage, type ProjectScope } from "../../project-page";
import { StageTag, StatusPill, statusLabels } from "../project-delivery";

type View = FunctionReturnType<typeof api.projectReview.forDeliverable>;

const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});
const when = (time: number) => dateTime.format(new Date(time));

function sizeLabel(bytes?: number) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function problem(cause: unknown) {
  const value = cause instanceof Error ? cause.message : "";
  if (value.includes("NO_REVIEWER"))
    return "Name a reviewer before submitting.";
  if (value.includes("ALREADY_SUBMITTED"))
    return "A revision is already waiting for review.";
  if (value.includes("DOCUMENT_REQUIRED"))
    return "Attach a file or enter a document number or link.";
  if (value.includes("FILE_TOO_LARGE")) return "Files can be up to 100 MB.";
  if (value.includes("SELF_REVIEW"))
    return "You submitted this revision, so someone else has to review it.";
  if (value.includes("DELIVERABLE_COMPLETED"))
    return "This deliverable is accepted. Start a new revision to change it.";
  if (value.includes("OWNER_NOT_ON_PROJECT"))
    return "That person can't open this project yet.";
  if (value.includes("CONFLICT"))
    return "Someone else just changed this. Try again.";
  if (value.includes("FORBIDDEN"))
    return "Your account can't do this on this deliverable.";
  return "Couldn't save this. Check the details and try again.";
}

export function DeliverableDetail() {
  return <ProjectPage>{(scope) => <Body scope={scope} />}</ProjectPage>;
}

function Body({ scope }: { scope: ProjectScope }) {
  const { deliverableId } = useParams<{ deliverableId: string }>();
  const id = deliverableId as Id<"projectDeliverables">;
  const today = localToday();
  const matrix = useQuery(api.projectDelivery.matrix, { ...scope, today });
  const view = useQuery(api.projectReview.forDeliverable, {
    ...scope,
    deliverableId: id,
  });
  const back = `/projects/${scope.projectId}/delivery`;

  if (matrix === undefined || view === undefined)
    return (
      <p className="mt-6 text-sm text-muted-foreground" role="status">
        Loading deliverable…
      </p>
    );
  const stage = matrix.stages.find((s) =>
    s.deliverables.some((d) => d._id === id),
  );
  const row = [
    ...matrix.stages.flatMap((s) => s.deliverables),
    ...matrix.unstaged,
  ].find((d) => d._id === id);
  if (!row)
    return (
      <p className="mt-6 text-sm text-muted-foreground">
        This deliverable was not found.{" "}
        <Link className="text-primary underline" href={back}>
          Back to deliverables
        </Link>
      </p>
    );

  return (
    <div className="mt-6">
      <Link
        className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground"
        href={back}
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        All deliverables
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StageTag name={stage?.name} />
            <StatusPill row={row} />
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">
            {row.title}
          </h2>
          {row.discipline ? (
            <p className="mt-0.5 text-sm text-muted-foreground">
              {row.discipline}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="grid min-w-0 grid-cols-1 gap-6">
          <Files deliverableId={id} row={row} scope={scope} view={view} />
          <Comments deliverableId={id} scope={scope} view={view} />
          <ChangeLog view={view} />
        </div>
        <Details matrix={matrix} row={row} scope={scope} stageId={stage?._id} />
      </div>
    </div>
  );
}

function Files({
  scope,
  deliverableId,
  row,
  view,
}: {
  scope: ProjectScope;
  deliverableId: Id<"projectDeliverables">;
  row: { workStatus: keyof typeof statusLabels; reviewerSubject?: string };
  view: View;
}) {
  const uploadUrl = useMutation(api.projectReview.generateUploadUrl);
  const submit = useMutation(api.projectReview.submit);
  const decide = useMutation(api.projectReview.decide);
  const startRevision = useMutation(api.projectReview.startRevision);
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [acting, setActing] = useState<"accept" | "return" | null>(null);
  // The review box turns into the decision in place, holds, then folds away.
  const [decided, setDecided] = useState<string | null>(null);
  const reviewBox = useRef<HTMLDivElement>(null);
  const boxHeight = useRef(0);
  useLayoutEffect(() => {
    const el = reviewBox.current;
    if (!decided || !el) return;
    morphHeight(el, boxHeight.current);
    const timer = window.setTimeout(
      () => collapseAway(el, () => setDecided(null), 16),
      CONFIRM_HOLD_MS,
    );
    return () => window.clearTimeout(timer);
  }, [decided]);

  async function decideWaiting(
    submission: {
      _id: Id<"projectDeliverableSubmissions">;
      revisionLabel: string;
    },
    action: "accept" | "return",
  ) {
    setActing(action);
    const ok = await run(() =>
      decide({ ...scope, submissionId: submission._id, action, comment }),
    );
    setActing(null);
    if (!ok) return;
    boxHeight.current = reviewBox.current?.offsetHeight ?? 0;
    setComment("");
    setDecided(
      action === "accept"
        ? `${submission.revisionLabel} accepted.`
        : `${submission.revisionLabel} sent back with your comment.`,
    );
  }

  const waiting = view.submissions.find((s) => s.status === "submitted");
  const canUpload =
    view.canSubmit &&
    (row.workStatus === "not_started" ||
      row.workStatus === "in_progress" ||
      row.workStatus === "returned");
  const nextLabel = `Rev ${String.fromCharCode(65 + Math.min(view.latestSeq, 25))}`;

  async function run(task: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await task();
      return true;
    } catch (cause) {
      setError(problem(cause));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const ok = await run(async () => {
      let attached: { storageId: Id<"_storage">; name: string } | undefined;
      if (file) {
        const url = await uploadUrl({ ...scope, deliverableId });
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": file.type || "application/octet-stream" },
          body: file,
        });
        if (!response.ok) throw new Error("UPLOAD_FAILED");
        const { storageId } = (await response.json()) as {
          storageId: Id<"_storage">;
        };
        attached = { storageId, name: file.name };
      }
      await submit({
        ...scope,
        deliverableId,
        revisionLabel: String(values.get("revision") || nextLabel),
        documentRef: String(values.get("reference") || "") || undefined,
        note: String(values.get("note") || "") || undefined,
        file: attached,
        expectedSeq: view.latestSeq,
      });
    });
    if (ok) {
      form.reset();
      setFile(null);
    }
  }

  return (
    <Panel
      description="Each upload is a revision. The reviewer accepts it or sends it back with a comment."
      title="Files and revisions"
    >
      {decided ? (
        <div
          className="mb-4 rounded-xl border border-primary/40 bg-primary/[0.08] p-4"
          ref={reviewBox}
        >
          <p
            className="confirm-in flex items-center gap-3 text-sm font-medium text-primary"
            role="status"
          >
            <span className="confirm-check grid size-6 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
              <Check aria-hidden="true" className="size-3.5" />
            </span>
            {decided}
          </p>
        </div>
      ) : waiting && view.canDecide ? (
        <div
          className="mb-4 rounded-xl border border-primary/25 bg-primary/5 p-4"
          ref={reviewBox}
        >
          <p className="text-sm font-medium">
            {waiting.revisionLabel} is waiting for your review
          </p>
          <textarea
            className={cn(inputClass, "min-h-20")}
            maxLength={1000}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Comment (needed when you send it back)"
            value={comment}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              className="h-10 px-4"
              disabled={busy}
              onClick={() => decideWaiting(waiting, "accept")}
              pending={acting === "accept"}
              type="button"
            >
              <Check aria-hidden="true" />
              Accept
            </Button>
            <Button
              className="h-10 px-4"
              disabled={busy || !comment.trim()}
              onClick={() => decideWaiting(waiting, "return")}
              pending={acting === "return"}
              type="button"
              variant="outline"
            >
              <Undo2 aria-hidden="true" />
              Send back
            </Button>
          </div>
        </div>
      ) : null}

      {view.submissions.length === 0 ? (
        <p className="text-sm text-muted-foreground">No files yet.</p>
      ) : (
        <ul className="-mx-5 divide-y divide-border/70 sm:-mx-6">
          {view.submissions.map((s) => (
            <li
              className="flex items-start gap-3 px-5 py-3 sm:px-6"
              key={s._id}
            >
              <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground">
                <FileText aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">{s.revisionLabel}</span>
                  <span className="truncate">
                    {s.fileName ?? s.documentRef}
                  </span>
                  {s.fileSize ? (
                    <span className="readout text-xs text-muted-foreground">
                      {sizeLabel(s.fileSize)}
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {s.submittedByLabel} · {when(s.submittedAt)}
                  {s.note ? ` · ${s.note}` : ""}
                </p>
                {s.decisionComment ? (
                  <p className="mt-1 text-[13px]">
                    <span className="text-muted-foreground">
                      {s.decidedByLabel}:
                    </span>{" "}
                    {s.decisionComment}
                  </p>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Pill
                  tone={
                    s.status === "accepted"
                      ? "good"
                      : s.status === "returned"
                        ? "attention"
                        : s.status === "submitted"
                          ? "info"
                          : "neutral"
                  }
                >
                  {s.status === "submitted"
                    ? "In review"
                    : s.status === "superseded"
                      ? "Superseded"
                      : s.status === "accepted"
                        ? "Accepted"
                        : "Sent back"}
                </Pill>
                {s.fileUrl ? (
                  <a
                    aria-label={`Download ${s.fileName}`}
                    className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
                    href={s.fileUrl}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <Download aria-hidden="true" className="size-4" />
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      {canUpload ? (
        <form
          className="mt-4 grid gap-3 rounded-xl border border-dashed border-border p-4 sm:grid-cols-[120px_minmax(0,1fr)]"
          onSubmit={handleSubmit}
        >
          <label className="text-sm font-medium">
            Revision
            <input
              className={inputClass}
              defaultValue={nextLabel}
              key={nextLabel}
              maxLength={50}
              name="revision"
              required
            />
          </label>
          <div className="text-sm font-medium">
            File
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <input
                className="sr-only"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                ref={fileInput}
                type="file"
              />
              <Button
                className="h-9"
                onClick={() => fileInput.current?.click()}
                type="button"
                variant="outline"
              >
                <Paperclip aria-hidden="true" />
                {file ? "Change file" : "Choose file"}
              </Button>
              <span className="truncate text-[13px] font-normal text-muted-foreground">
                {file
                  ? `${file.name} · ${sizeLabel(file.size)}`
                  : "PDF, drawing or any file up to 100 MB"}
              </span>
            </div>
          </div>
          <label className="text-sm font-medium sm:col-span-2">
            Or a document number or link
            <input
              className={inputClass}
              maxLength={500}
              name="reference"
              placeholder="M-101 or a link to your document system"
            />
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            Note for the reviewer
            <input className={inputClass} maxLength={500} name="note" />
          </label>
          <div className="flex items-center justify-end gap-3 sm:col-span-2">
            {!row.reviewerSubject ? (
              <p className="mr-auto text-[13px] text-amber-700 dark:text-amber-300">
                Name a reviewer on the right first.
              </p>
            ) : null}
            <Button
              disabled={busy || !row.reviewerSubject}
              pending={busy}
              pendingLabel="Uploading…"
              type="submit"
            >
              <Upload aria-hidden="true" />
              {busy ? "Uploading…" : "Submit for review"}
            </Button>
          </div>
        </form>
      ) : row.workStatus === "accepted" && view.canSubmit ? (
        <form
          className="mt-4 flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const reason = String(
              new FormData(event.currentTarget).get("reason") || "",
            );
            void run(() => startRevision({ ...scope, deliverableId, reason }));
          }}
        >
          <label className="min-w-56 flex-1 text-sm font-medium">
            Why a new revision?
            <input
              className={inputClass}
              maxLength={500}
              name="reason"
              placeholder="Client comments on the issued set"
              required
            />
          </label>
          <Button disabled={busy} type="submit" variant="outline">
            Start a new revision
          </Button>
        </form>
      ) : null}
      {error ? (
        <p className="mt-3 text-[13px] text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </Panel>
  );
}

function Comments({
  scope,
  deliverableId,
  view,
}: {
  scope: ProjectScope;
  deliverableId: Id<"projectDeliverables">;
  view: View;
}) {
  const addComment = useMutation(api.projectReview.addComment);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Comments show the moment they're sent, marked "Sending", and are put
  // back in the box if the save fails.
  const [sending, setSending] = useState<{ key: number; body: string }[]>([]);
  const comments = [...view.comments].reverse();

  return (
    <Panel title={`Comments (${view.comments.length})`}>
      {comments.length === 0 && sending.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <MessageSquare aria-hidden="true" className="size-4" />
          No comments yet.
        </p>
      ) : (
        <ul className="grid gap-4">
          {comments.map((c) => (
            <li className="flex gap-3" key={c._id}>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {c.authorLabel
                  .split(/\s+/)
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="text-[13px]">
                  <span className="font-medium">{c.authorLabel}</span>{" "}
                  <span className="text-muted-foreground">
                    {when(c.createdAt)}
                  </span>
                </p>
                <p className="mt-0.5 text-sm whitespace-pre-wrap">{c.body}</p>
              </div>
            </li>
          ))}
          {sending.map((c) => (
            <li className="flex gap-3 opacity-60" key={`sending-${c.key}`}>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                You
              </span>
              <div className="min-w-0">
                <p className="text-[13px]">
                  <span className="font-medium">You</span>{" "}
                  <span className="text-muted-foreground">Sending…</span>
                </p>
                <p className="mt-0.5 text-sm whitespace-pre-wrap">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-4"
        onSubmit={async (event) => {
          event.preventDefault();
          const text = body;
          if (!text.trim()) return;
          const key = Date.now();
          setSending((all) => [...all, { key, body: text }]);
          setBody("");
          setError(null);
          try {
            await addComment({ ...scope, deliverableId, body: text });
          } catch (cause) {
            setError(problem(cause));
            setBody((current) => current || text);
          } finally {
            setSending((all) => all.filter((c) => c.key !== key));
          }
        }}
      >
        <label className="sr-only" htmlFor="new-comment">
          Add a comment
        </label>
        <textarea
          className={cn(inputClass, "min-h-20")}
          id="new-comment"
          maxLength={2000}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Add a comment"
          value={body}
        />
        <div className="mt-2 flex items-center justify-end gap-3">
          {error ? (
            <p className="mr-auto text-[13px] text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <Button disabled={!body.trim()} type="submit">
            Comment
          </Button>
        </div>
      </form>
    </Panel>
  );
}

const eventText: Record<
  View["events"][number]["action"],
  (e: View["events"][number]) => string
> = {
  created: (e) => `created this deliverable${e.reason ? ` (${e.reason})` : ""}`,
  owner_changed: (e) => `changed the owner to ${e.to ?? "nobody"}`,
  reviewer_changed: (e) => `changed the reviewer to ${e.to ?? "nobody"}`,
  due_date_changed: (e) =>
    e.to
      ? `set the due date to ${formatDay(e.to, true)}`
      : "cleared the due date",
  stage_changed: (e) =>
    e.to ? `moved it to ${e.to}` : "removed it from its stage",
  status_changed: (e) =>
    `marked it ${statusLabels[e.to as keyof typeof statusLabels]?.toLowerCase() ?? e.to}`,
  required_changed: (e) =>
    e.to === "true" ? "marked it required" : "marked it optional",
  submitted: (e) => `submitted ${e.to ?? "a revision"} for review`,
  accepted: (e) => `accepted ${e.to ?? "the revision"}`,
  returned: (e) => `sent ${e.to ?? "the revision"} back`,
  revision_started: () => "started a new revision",
};

function ChangeLog({ view }: { view: View }) {
  const [all, setAll] = useState(false);
  const events = all ? view.events : view.events.slice(0, 6);
  return (
    <Panel title="Change log">
      {events.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing yet.</p>
      ) : (
        <ol className="relative grid gap-3 border-l border-border pl-4">
          {events.map((e) => (
            <li className="relative" key={e._id}>
              <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-card bg-muted-foreground/50" />
              <p className="text-[13px]">
                <span className="font-medium">{e.actorLabel}</span>{" "}
                {eventText[e.action](e)}
              </p>
              <p className="text-xs text-muted-foreground">
                {when(e.occurredAt)}
                {e.reason && e.action !== "created" ? ` · ${e.reason}` : ""}
              </p>
            </li>
          ))}
        </ol>
      )}
      {view.events.length > 6 ? (
        <button
          className="mt-3 text-[13px] font-medium text-primary hover:underline"
          onClick={() => setAll(!all)}
          type="button"
        >
          {all ? "Show less" : `Show all ${view.events.length}`}
        </button>
      ) : null}
    </Panel>
  );
}

function Details({
  scope,
  matrix,
  row,
  stageId,
}: {
  scope: ProjectScope;
  matrix: FunctionReturnType<typeof api.projectDelivery.matrix>;
  row: {
    _id: Id<"projectDeliverables">;
    ownerSubject?: string;
    reviewerSubject?: string;
    dueDate?: string;
    workStatus: keyof typeof statusLabels;
  };
  stageId?: Id<"projectStages">;
}) {
  const assign = useMutation(api.projectDelivery.assign);
  const setWorkStatus = useMutation(api.projectDelivery.setWorkStatus);
  const [error, setError] = useState<string | null>(null);
  const locked = row.workStatus === "accepted";

  async function save(patch: {
    ownerSubject?: string | null;
    reviewerSubject?: string | null;
    dueDate?: string | null;
    stageId?: Id<"projectStages"> | null;
  }) {
    setError(null);
    try {
      await assign({ ...scope, deliverableId: row._id, ...patch });
    } catch (cause) {
      setError(problem(cause));
    }
  }

  const select = (
    label: string,
    value: string | undefined,
    onChange: (value: string | null) => void,
    options: { value: string; label: string }[],
    empty: string,
  ) => (
    <label className="block text-xs font-medium text-muted-foreground">
      {label}
      <select
        className={cn(inputClass, "text-foreground")}
        disabled={locked}
        onChange={(event) => onChange(event.target.value || null)}
        value={value ?? ""}
      >
        <option value="">{empty}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
  const people = matrix.people.map((p) => ({
    value: p.subject,
    label: p.label,
  }));

  return (
    <Panel className="lg:sticky lg:top-6" title="Details">
      <div className="grid gap-3">
        {select(
          "Stage",
          stageId,
          (value) => save({ stageId: value as Id<"projectStages"> | null }),
          matrix.stages.map((s) => ({ value: s._id, label: s.name })),
          "No stage",
        )}
        {select(
          "Owner",
          row.ownerSubject,
          (value) => save({ ownerSubject: value }),
          people,
          "Unassigned",
        )}
        {select(
          "Reviewer",
          row.reviewerSubject,
          (value) => save({ reviewerSubject: value }),
          people,
          "Unassigned",
        )}
        <label className="block text-xs font-medium text-muted-foreground">
          Due date
          <input
            className={cn(inputClass, "text-foreground")}
            defaultValue={row.dueDate ?? ""}
            disabled={locked}
            key={row.dueDate ?? "none"}
            onBlur={(event) => {
              const value = event.currentTarget.value || null;
              if ((value ?? undefined) !== row.dueDate)
                void save({ dueDate: value });
            }}
            type="date"
          />
        </label>
        {row.workStatus === "not_started" ? (
          <Button
            onClick={() =>
              setWorkStatus({
                ...scope,
                deliverableId: row._id,
                status: "in_progress",
              }).catch((cause) => setError(problem(cause)))
            }
            type="button"
            variant="outline"
          >
            Start work
          </Button>
        ) : null}
        {locked ? (
          <p className="text-xs text-muted-foreground">
            Accepted deliverables are locked. Start a new revision to change
            them.
          </p>
        ) : null}
        {error ? (
          <p className="text-[13px] text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Panel>
  );
}
