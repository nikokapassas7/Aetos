/// <reference types="vite/client" />
/**
 * Local preview backend for screen design and walkthroughs.
 *
 * Runs every Convex function in memory through convex-test with seeded
 * synthetic data, and answers the preview client in apps/web/src/preview.
 * It trusts the identity header it is sent, so it listens on 127.0.0.1 only
 * and must never be deployed. Start it with `npm run preview:backend`.
 */
import { createServer } from "node:http";
import { convexTest } from "convex-test";
import { makeFunctionReference } from "convex/server";
import { convexToJson, jsonToConvex, type Value } from "convex/values";
import { test } from "vitest";
import schema from "../../convex/schema";
import { seedPreview } from "./seed";

const modules = import.meta.glob("../../convex/**/*.{ts,js}");
const PORT = Number(process.env.AETOS_PREVIEW_PORT ?? 3212);

type Call = {
  kind: "query" | "mutation" | "action";
  name: string;
  args: Record<string, unknown>;
  subject?: string;
};

test("preview backend", async () => {
  const t = convexTest(schema, modules);
  const people = await seedPreview(t);
  const identityFor = (subject: string) => {
    const person = people.find((p) => p.subject === subject) ?? people[0];
    return {
      subject: person.subject,
      email: person.email,
      name: person.name,
      tokenIdentifier: `preview|${person.subject}`,
    };
  };

  const server = createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "content-type");
    if (req.method === "OPTIONS") return void res.end();
    if (req.method === "GET" && req.url === "/people") {
      res.setHeader("content-type", "application/json");
      return void res.end(JSON.stringify(people));
    }
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", async () => {
      res.setHeader("content-type", "application/json");
      try {
        const call = JSON.parse(body) as Call;
        const actor = t.withIdentity(identityFor(call.subject ?? ""));
        // convex-test resolves "module:function" names like the real client.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ref = makeFunctionReference(call.name) as any;
        const args = jsonToConvex(call.args as never) as Record<string, Value>;
        const value =
          call.kind === "query"
            ? await actor.query(ref, args)
            : call.kind === "mutation"
              ? await actor.mutation(ref, args)
              : await actor.action(ref, args);
        res.end(
          JSON.stringify({
            ok: true,
            value: convexToJson((value ?? null) as Value),
          }),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        res.end(JSON.stringify({ ok: false, error: message }));
      }
    });
  });
  await new Promise<void>((resolve) =>
    server.listen(PORT, "127.0.0.1", resolve),
  );
  console.log(`Aetos preview backend on http://127.0.0.1:${PORT}`);
  await new Promise(() => {});
});
