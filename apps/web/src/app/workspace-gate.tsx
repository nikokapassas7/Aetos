"use client";

import { useUser, UserButton } from "@clerk/nextjs";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import { Building2, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../../../convex/_generated/api";
import { BrandLockup } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";

export function WorkspaceGate() {
  return (
    <>
      <AuthLoading>
        <WorkspaceShell>
          <p className="text-sm text-muted-foreground" role="status">
            Connecting your account…
          </p>
        </WorkspaceShell>
      </AuthLoading>
      <Authenticated>
        <WorkspaceContent />
      </Authenticated>
      <Unauthenticated>
        <WorkspaceShell>
          <h1 className="text-2xl font-semibold tracking-tight">
            Your account isn’t connected yet
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Sign out, then sign in again. Your firm information stays protected
            until the connection is verified.
          </p>
        </WorkspaceShell>
      </Unauthenticated>
    </>
  );
}

function WorkspaceShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <header className="flex items-center justify-between border-b border-border pb-5">
          <div>
            <BrandLockup />
            <p className="mt-1 text-xs text-muted-foreground">
              Mechanical site survey workspace
            </p>
          </div>
          <UserButton />
        </header>
        <section className="mt-12 rounded-2xl border border-border bg-card p-7 sm:p-10">
          {children}
        </section>
      </div>
    </main>
  );
}

function WorkspaceContent() {
  const { isLoaded, user } = useUser();
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const createWorkspace = useMutation(api.firms.createWorkspace);
  const acceptInvitation = useMutation(api.firms.acceptInvitation);
  const [firmName, setFirmName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [inviteMessage, setInviteMessage] = useState<string | null>(null);
  const [inviteFailed, setInviteFailed] = useState(false);
  const invitationToken = user?.publicMetadata.aetosFlowInviteToken;

  useEffect(() => {
    if (
      !isLoaded ||
      workspace !== null ||
      typeof invitationToken !== "string"
    ) {
      return;
    }
    let active = true;
    void acceptInvitation({ token: invitationToken }).then(
      () => {
        if (active) setInviteMessage("You’ve joined your firm workspace.");
      },
      () => {
        if (active) {
          setInviteFailed(true);
          setInviteMessage(
            "This invitation can’t be used. Ask your firm administrator to send a new one.",
          );
        }
      },
    );
    return () => {
      active = false;
    };
  }, [acceptInvitation, invitationToken, isLoaded, workspace]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      await createWorkspace({ name: firmName });
    } catch {
      setError(
        "We couldn’t create that workspace. Check the firm name and try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <WorkspaceShell>
      {workspace === undefined ? (
        <div aria-live="polite">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Loading your workspace…
          </p>
        </div>
      ) : workspace ? (
        <>
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Building2 aria-hidden="true" className="size-6" />
          </div>
          <p className="mt-6 text-sm font-medium text-muted-foreground">
            Your firm workspace
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            {workspace.name}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
            {workspace.role === "owner"
              ? "Your account is set up as the firm owner. You can prepare and review site visits, manage team access, and test the full workflow."
              : `Your account has ${workspace.role} access. Prepare projects and equipment surveys in Aetos Flow.`}
          </p>
          <p className="mt-6 inline-flex rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground">
            {workspace.role === "owner"
              ? "Owner"
              : workspace.role === "admin"
                ? "Administrator"
                : "Engineer"}
          </p>
          {workspace.role === "owner" || workspace.role === "admin" ? (
            <p className="mt-6">
              <Link
                className="text-sm font-medium text-primary underline underline-offset-4"
                href="/firm/members"
              >
                Manage team access
              </Link>
            </p>
          ) : null}
          {workspace.role === "engineer" ||
          workspace.role === "admin" ||
          workspace.role === "owner" ? (
            <p className="mt-6">
              <Link
                className="text-sm font-medium text-primary underline underline-offset-4"
                href="/projects"
              >
                Open projects and visits
              </Link>
            </p>
          ) : null}
        </>
      ) : (
        <>
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Building2 aria-hidden="true" className="size-6" />
          </div>
          <p className="mt-6 text-sm font-medium text-muted-foreground">
            {typeof invitationToken === "string"
              ? "Firm invitation"
              : "First, set up your firm"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            {typeof invitationToken === "string"
              ? "Joining your firm"
              : "Create your workspace"}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
            {typeof invitationToken === "string"
              ? (inviteMessage ?? "Preparing your invitation…")
              : "Use your engineering firm’s name. The account creating it becomes the workspace owner."}
          </p>
          {inviteFailed ? (
            <p className="mt-4 text-sm text-destructive" role="alert">
              Ask your firm administrator to send a new invitation.
            </p>
          ) : null}
          {typeof invitationToken !== "string" ? (
            <form className="mt-8 max-w-lg space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="firm-name">
                  Firm name
                </label>
                <input
                  autoComplete="organization"
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
                  id="firm-name"
                  maxLength={100}
                  minLength={2}
                  onChange={(event) => setFirmName(event.target.value)}
                  placeholder="e.g. Northline Engineering"
                  required
                  value={firmName}
                />
                {error ? (
                  <p className="text-sm text-destructive" role="alert">
                    {error}
                  </p>
                ) : null}
              </div>
              <Button className="h-10 px-4" disabled={isSaving} type="submit">
                {isSaving ? "Creating workspace…" : "Create workspace"}
              </Button>
            </form>
          ) : null}
        </>
      )}
    </WorkspaceShell>
  );
}
