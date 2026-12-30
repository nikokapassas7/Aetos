import { auth, clerkClient } from "@clerk/nextjs/server";
import { ConvexHttpClient } from "convex/browser";
import { randomBytes } from "node:crypto";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";

type InvitationRequest = {
  firmId?: unknown;
  email?: unknown;
  role?: unknown;
  segmentIds?: unknown;
};

const ROLES = ["admin", "segment_lead", "lead_engineer", "engineer"] as const;
type InviteRole = (typeof ROLES)[number];

export async function POST(request: Request) {
  // The hosted demo never sends email or creates accounts.
  if (process.env.NEXT_PUBLIC_AETOS_DEMO_SITE === "1")
    return Response.json(
      { error: "Inviting people is turned off in this demo." },
      { status: 403 },
    );
  const { userId, getToken } = await auth();
  if (!userId)
    return Response.json(
      { error: "Sign in to invite a member." },
      { status: 401 },
    );

  const body = (await request
    .json()
    .catch(() => null)) as InvitationRequest | null;
  if (
    typeof body?.firmId !== "string" ||
    typeof body.email !== "string" ||
    !ROLES.includes(body.role as InviteRole) ||
    (body.segmentIds !== undefined &&
      (!Array.isArray(body.segmentIds) ||
        body.segmentIds.length > 20 ||
        body.segmentIds.some((id) => typeof id !== "string")))
  ) {
    return Response.json(
      { error: "Check the email address and role." },
      { status: 400 },
    );
  }

  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  const sessionToken = await getToken({ template: "convex" });
  if (!convexUrl || !sessionToken) {
    return Response.json(
      { error: "The secure workspace connection is unavailable." },
      { status: 503 },
    );
  }

  const convex = new ConvexHttpClient(convexUrl);
  convex.setAuth(sessionToken);
  const token = randomBytes(32).toString("hex");
  let invitationId: Id<"invitations">;
  try {
    invitationId = await convex.mutation(api.firms.createInvitation, {
      firmId: body.firmId as Id<"firms">,
      email: body.email,
      role: body.role as InviteRole,
      segmentIds: body.segmentIds as Id<"segments">[] | undefined,
      token,
    });
  } catch {
    return Response.json(
      {
        error:
          "You don’t have permission to invite this member, or an invite is already pending.",
      },
      { status: 403 },
    );
  }

  let clerkInvitationId: string | undefined;
  try {
    const client = await clerkClient();
    const sent = await client.invitations.createInvitation({
      emailAddress: body.email.trim().toLowerCase(),
      publicMetadata: { aetosFlowInviteToken: token },
      ignoreExisting: true,
    });
    clerkInvitationId = sent.id;
    await convex.mutation(api.firms.recordInvitationSent, {
      firmId: body.firmId as Id<"firms">,
      invitationId,
      clerkInvitationId,
    });
    return Response.json({ ok: true });
  } catch {
    if (clerkInvitationId) {
      await clerkClient()
        .then((client) =>
          client.invitations.revokeInvitation(clerkInvitationId!),
        )
        .catch(() => undefined);
    }
    await convex
      .mutation(api.firms.cancelInvitation, {
        firmId: body.firmId as Id<"firms">,
        invitationId,
      })
      .catch(() => undefined);
    return Response.json(
      {
        error:
          "The invitation email couldn’t be sent. Check the address and try again.",
      },
      { status: 502 },
    );
  }
}

export async function DELETE(request: Request) {
  const { userId, getToken } = await auth();
  if (!userId)
    return Response.json({ error: "Sign in first." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as {
    firmId?: unknown;
    invitationId?: unknown;
  } | null;
  if (
    typeof body?.firmId !== "string" ||
    typeof body.invitationId !== "string"
  ) {
    return Response.json(
      { error: "Choose an invitation to cancel." },
      { status: 400 },
    );
  }
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  const sessionToken = await getToken({ template: "convex" });
  if (!convexUrl || !sessionToken) {
    return Response.json(
      { error: "The secure workspace connection is unavailable." },
      { status: 503 },
    );
  }
  const convex = new ConvexHttpClient(convexUrl);
  convex.setAuth(sessionToken);
  try {
    const result = await convex.mutation(api.firms.cancelInvitation, {
      firmId: body.firmId as Id<"firms">,
      invitationId: body.invitationId as Id<"invitations">,
    });
    if (result.clerkInvitationId) {
      await (
        await clerkClient()
      ).invitations
        .revokeInvitation(result.clerkInvitationId)
        .catch(() => undefined);
    }
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "This invitation could not be cancelled." },
      { status: 403 },
    );
  }
}
