"use client";

import { useUser } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { Building2, LoaderCircle } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { SignedInOnly, StatusScreen } from "@/components/workspace-shell";
import { WorkspaceHome } from "./workspace-home";

export function WorkspaceGate() {
  return (
    <SignedInOnly>
      <WorkspaceContent />
    </SignedInOnly>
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

  if (workspace) {
    return (
      <WorkspaceHome
        firmId={workspace.firmId}
        firmName={workspace.name}
        firstName={user?.firstName ?? undefined}
      />
    );
  }

  return (
    <StatusScreen account>
      {workspace === undefined ? (
        <div aria-live="polite">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Loading your workspace…
          </p>
        </div>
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
              <Button
                className="h-10 px-4"
                disabled={isSaving}
                pending={isSaving}
                type="submit"
              >
                {isSaving ? "Creating workspace…" : "Create workspace"}
              </Button>
            </form>
          ) : null}
        </>
      )}
    </StatusScreen>
  );
}
