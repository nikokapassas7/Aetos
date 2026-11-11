"use client";

import { useMutation, useQuery } from "convex/react";
import { LoaderCircle, UserPlus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Panel, Pill } from "@/components/ui/panel";
import { inputClass } from "@/components/ui/modal";
import {
  NoWorkspace,
  PageHeading,
  SignedInOnly,
  WorkspaceShell,
} from "@/components/workspace-shell";

export function MembersWorkspace() {
  return (
    <SignedInOnly>
      <MembersContent />
    </SignedInOnly>
  );
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceShell active="team" crumbs={[{ label: "Team" }]}>
      <div className="max-w-4xl">{children}</div>
    </WorkspaceShell>
  );
}

const roleNames = {
  owner: "Owner",
  admin: "Administrator",
  engineer: "Engineer",
};

function initials(text: string) {
  const parts = text
    .replace(/@.*/, "")
    .split(/[\s._-]+/)
    .filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

function MembersContent() {
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const canManage = workspace?.role === "owner" || workspace?.role === "admin";
  const data = useQuery(
    api.firms.listMembers,
    workspace && canManage ? { firmId: workspace.firmId } : "skip",
  );
  const updateMember = useMutation(api.firms.updateMember);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"engineer" | "admin">("engineer");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/firm-invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firmId: workspace.firmId, email, role }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok)
        throw new Error(result.error ?? "Could not send the invitation.");
      setEmail("");
      setMessage(
        "Invitation sent. They can join using the link in their email.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not send the invitation.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (workspace === undefined || (canManage && data === undefined)) {
    return (
      <PageShell>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          Loading team access…
        </p>
      </PageShell>
    );
  }
  if (!workspace) return <NoWorkspace />;
  if (!canManage || !data)
    return (
      <PageShell>
        <PageHeading
          description="Ask your firm owner or an administrator to invite people or change roles."
          title="Team"
        />
      </PageShell>
    );

  return (
    <PageShell>
      <PageHeading
        description="Invite people and set their role. Who approves engineering values is set per project, on its Changes tab."
        eyebrow={workspace.name}
        title="Team"
      />

      <Panel
        className="mt-8"
        description="They get an email with a link to join this workspace."
        title="Invite someone"
      >
        <form
          className="grid gap-3 sm:grid-cols-[1fr_180px_auto] sm:items-end"
          onSubmit={invite}
        >
          <label className="text-sm font-medium" htmlFor="member-email">
            Email
            <input
              autoComplete="email"
              className={inputClass}
              id="member-email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@firm.com"
              required
              type="email"
              value={email}
            />
          </label>
          <label className="text-sm font-medium" htmlFor="member-role">
            Role
            <select
              className={inputClass}
              id="member-role"
              onChange={(event) =>
                setRole(event.target.value as "engineer" | "admin")
              }
              value={role}
            >
              <option value="engineer">Engineer</option>
              {workspace.role === "owner" ? (
                <option value="admin">Administrator</option>
              ) : null}
            </select>
          </label>
          <Button className="h-10 gap-2 px-4" disabled={busy} type="submit">
            <UserPlus aria-hidden="true" className="size-4" />
            {busy ? "Sending…" : "Send invite"}
          </Button>
          {message ? (
            <p
              className="text-sm text-emerald-700 sm:col-span-3 dark:text-emerald-300"
              role="status"
            >
              {message}
            </p>
          ) : null}
          {error ? (
            <p className="text-sm text-destructive sm:col-span-3" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      </Panel>

      <Panel
        bodyClassName="p-0 sm:p-0"
        className="mt-6"
        description="Engineers see the projects they create, review or lead a visit on. Owners and administrators see every project."
        title={`Members (${data.members.filter((m) => m.status === "active").length})`}
      >
        <ul className="divide-y divide-border/70">
          {data.members.map((member) => {
            const label =
              member.name ??
              member.email ??
              (member.role === "owner" ? "Workspace owner" : "Team member");
            const inactive = member.status === "inactive";
            return (
              <li
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6"
                key={member._id}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {initials(label)}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`truncate text-sm font-medium ${inactive ? "text-muted-foreground line-through" : ""}`}
                    >
                      {label}
                    </p>
                    {member.name && member.email ? (
                      <p className="truncate text-[13px] text-muted-foreground">
                        {member.email}
                      </p>
                    ) : null}
                  </div>
                </div>
                {member.role === "owner" ? (
                  <Pill tone="info">Owner</Pill>
                ) : inactive ? (
                  <Pill>No access</Pill>
                ) : (
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Role for ${label}`}
                      className="h-9 rounded-lg border border-input bg-background px-2 text-[13px]"
                      disabled={busy}
                      onChange={async (event) => {
                        setBusy(true);
                        setError(null);
                        try {
                          await updateMember({
                            firmId: workspace.firmId,
                            membershipId: member._id as Id<"memberships">,
                            role: event.target.value as "admin" | "engineer",
                          });
                        } catch {
                          setError("We couldn’t update this person’s role.");
                        } finally {
                          setBusy(false);
                        }
                      }}
                      value={member.role}
                    >
                      <option value="engineer">{roleNames.engineer}</option>
                      {workspace.role === "owner" ? (
                        <option value="admin">{roleNames.admin}</option>
                      ) : null}
                    </select>
                    {confirming === member._id ? (
                      <>
                        <Button
                          className="h-9 px-3"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            setError(null);
                            try {
                              await updateMember({
                                firmId: workspace.firmId,
                                membershipId: member._id as Id<"memberships">,
                                status: "inactive",
                              });
                              setConfirming(null);
                            } catch {
                              setError(
                                "We couldn’t remove this person’s access.",
                              );
                            } finally {
                              setBusy(false);
                            }
                          }}
                          type="button"
                          variant="destructive"
                        >
                          Confirm remove
                        </Button>
                        <Button
                          className="h-9 px-3"
                          onClick={() => setConfirming(null)}
                          type="button"
                          variant="ghost"
                        >
                          Keep
                        </Button>
                      </>
                    ) : (
                      <Button
                        className="h-9 px-3 text-destructive hover:text-destructive"
                        disabled={busy}
                        onClick={() => setConfirming(member._id)}
                        type="button"
                        variant="outline"
                      >
                        Remove access
                      </Button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>

      {data.invitations.length ? (
        <Panel
          bodyClassName="p-0 sm:p-0"
          className="mt-6"
          title={`Pending invitations (${data.invitations.length})`}
        >
          <ul className="divide-y divide-border/70">
            {data.invitations.map((invitation) => (
              <li
                className="flex items-center justify-between gap-3 px-5 py-3.5 sm:px-6"
                key={invitation._id}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {invitation.email}
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    Invited as{" "}
                    {roleNames[invitation.role as keyof typeof roleNames] ??
                      invitation.role}
                  </p>
                </div>
                <Button
                  aria-label={`Cancel invitation for ${invitation.email}`}
                  className="h-9 gap-2 px-3"
                  onClick={async () => {
                    setBusy(true);
                    setError(null);
                    try {
                      const response = await fetch("/api/firm-invitations", {
                        method: "DELETE",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          firmId: workspace.firmId,
                          invitationId: invitation._id,
                        }),
                      });
                      if (!response.ok) throw new Error("cancel failed");
                    } catch {
                      setError("We couldn’t cancel this invitation.");
                    } finally {
                      setBusy(false);
                    }
                  }}
                  type="button"
                  variant="outline"
                >
                  <X aria-hidden="true" className="size-4" />
                  Cancel
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </PageShell>
  );
}
