import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

const http = httpRouter();
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Max-Age": "86400",
};

http.route({
  path: "/evidence-download",
  method: "OPTIONS",
  handler: httpAction(() =>
    Promise.resolve(new Response(null, { status: 204, headers: corsHeaders })),
  ),
});

http.route({
  path: "/evidence-download",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity?.subject)
      return new Response("Unauthorized", {
        status: 401,
        headers: corsHeaders,
      });
    const evidenceId = new URL(request.url).searchParams.get("evidenceId");
    if (!evidenceId)
      return new Response("Not found", { status: 404, headers: corsHeaders });
    let authorized;
    try {
      authorized = await ctx.runQuery(internal.evidence.authorizeDownload, {
        evidenceId: evidenceId as Id<"evidence">,
        subject: identity.subject,
      });
    } catch {
      return new Response("Not found", { status: 404, headers: corsHeaders });
    }
    if (!authorized)
      return new Response("Not found", { status: 404, headers: corsHeaders });
    const blob = await ctx.storage.get(authorized.storageId);
    if (!blob)
      return new Response("Not found", { status: 404, headers: corsHeaders });
    const safeName = authorized.sourceName.replace(/[\r\n"\\]/g, "_");
    return new Response(blob, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": authorized.contentType,
        "Content-Length": String(blob.size),
        "Content-Disposition": `inline; filename="${safeName}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }),
});

export default http;
