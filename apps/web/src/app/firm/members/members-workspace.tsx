"use client";

import Link from "next/link";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import { ArrowLeft, LoaderCircle, UserPlus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";

export function MembersWorkspace() {
  return (
    <>
      <AuthLoading>
        <PageShell>
          <p className="text-sm text-muted-foreground">
            Connecting your account…
          </p>
        </PageShell>
      </AuthLoading>
      <Authenticated>
        <MembersContent />
      </Authenticated>
      <Unauthenticated>
        <PageShell>
          <h1 className="text-2xl font-semibold">
            Sign in to manage your team
          </h1>
        </PageShell>
      </Unauthenticated>
    </>
  );
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-4xl">
        <header className="border-b border-border pb-5">
          <Link className="text-sm font-semibold text-primary" href="/">
            Aetos Flow
          </Link>
        </header>
        <section className="mt-8 rounded-2xl border border-border bg-card p-6 sm:p-9">
          {children}
        </section>
      </div>
    </main>
  );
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
  if (!workspace)
    return (
      <PageShell>
        <h1 className="text-2xl font-semibold">No firm workspace found</h1>
        <Link
          className="mt-4 inline-block text-sm text-primary underline"
          href="/"
        >
          Return to workspace
        </Link>
      </PageShell>
    );
  if (!canManage || !data)
    return (
      <PageShell>
        <h1 className="text-2xl font-semibold">
          Team access is for firm owners and administrators
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Ask your firm owner to update your access.
        </p>
      </PageShell>
    );

  return (
    <PageShell>
      <Link
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        href="/"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to workspace
      </Link>
      <div className="mt-6">
        <p className="text-sm font-medium text-muted-foreground">
          {workspace.name}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Team access
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Invite engineers to work on visits. Firm administrators can manage
          team access but do not automatically get access to survey records.
        </p>
      </div>

      <form
        className="mt-8 grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-[1fr_180px_auto]"
        onSubmit={invite}
      >
        <label className="sr-only" htmlFor="member-email">
          Team member email
        </label>
        <input
          autoComplete="email"
          className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
          id="member-email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="name@firm.com"
          required
          type="email"
          value={email}
        />
        <label className="sr-only" htmlFor="member-role">
          Access role
        </label>
        <select
          className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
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
        <Button className="h-10 gap-2" disabled={busy} type="submit">
          <UserPlus aria-hidden="true" className="size-4" />
          {busy ? "Sending…" : "Send invite"}
        </Button>
        {message ? (
          <p className="text-sm text-emerald-700 sm:col-span-3" role="status">
            {message}
          </p>
        ) : null}
        {error ? (
          <p className="text-sm text-destructive sm:col-span-3" role="alert">
            {error}
          </p>
        ) : null}
      </form>

      <section className="mt-9">
        <h2 className="text-lg font-semibold">Current members</h2>
        <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
          {data.members.map((member) => (
            <li
              className="flex flex-wrap items-center justify-between gap-3 p-4"
              key={member._id}
            >
              <div>
                <p className="text-sm font-medium">
                  {member.email ??
                    (member.role === "owner"
                      ? "Workspace owner"
                      : "Team member")}
                </p>
                <p className="mt-1 text-xs capitalize text-muted-foreground">
                  {member.status} · {member.role}
                </p>
              </div>
              {member.role !== "owner" ? (
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Role for ${member.email ?? "team member"}`}
                    className="h-9 rounded-lg border border-input bg-background px-2 text-xs"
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
                    <option value="engineer">Engineer</option>
                    {workspace.role === "owner" ? (
                      <option value="admin">Administrator</option>
                    ) : null}
                  </select>
                  <Button
                    className="h-9 px-3"
                    disabled={busy || member.status === "inactive"}
                    onClick={async () => {
                      setBusy(true);
                      setError(null);
                      try {
                        await updateMember({
                          firmId: workspace.firmId,
                          membershipId: member._id as Id<"memberships">,
                          status: "inactive",
                        });
                      } catch {
                        setError("We couldn’t remove this person’s access.");
                      } finally {
                        setBusy(false);
                      }
                    }}
                    type="button"
                  >
                    Remove access
                  </Button>
                </div>
              ) : (
                <span className="rounded-full bg-secondary px-3 py-1 text-xs">
                  Owner
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      {data.invitations.length ? (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Pending invitations</h2>
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
            {data.invitations.map((invitation) => (
              <li
                className="flex items-center justify-between gap-3 p-4"
                key={invitation._id}
              >
                <div>
                  <p className="text-sm font-medium">{invitation.email}</p>
                  <p className="mt-1 text-xs capitalize text-muted-foreground">
                    Invitation pending · {invitation.role}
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
        </section>
      ) : null}
    </PageShell>
  );
}
