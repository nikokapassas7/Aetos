import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

/**
 * Development-only list of synthetic test logins for the profile switcher.
 *
 * Reads apps/web/dev-profiles.local.json (gitignored; copy
 * dev-profiles.example.json to create it). In any build other than
 * `next dev` this route answers 404 and never touches the file, so test
 * passwords cannot reach a deployed site.
 */
export const dynamic = "force-dynamic";

type RawProfile = {
  label?: unknown;
  role?: unknown;
  email?: unknown;
  password?: unknown;
};

export type DevProfile = {
  label: string;
  role: string;
  email: string;
  password: string;
};

const notFound = () => new NextResponse(null, { status: 404 });

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function GET() {
  if (process.env.NODE_ENV !== "development") return notFound();

  const file = path.join(process.cwd(), "dev-profiles.local.json");
  let raw: string;
  try {
    raw = await readFile(file, "utf8");
  } catch {
    return NextResponse.json({ configured: false, profiles: [] });
  }

  let parsed: { password?: unknown; profiles?: unknown };
  try {
    parsed = JSON.parse(raw) as typeof parsed;
  } catch {
    return NextResponse.json(
      {
        configured: false,
        profiles: [],
        error: "dev-profiles.local.json is not valid JSON.",
      },
      { status: 500 },
    );
  }

  const sharedPassword = text(parsed.password);
  const list = Array.isArray(parsed.profiles)
    ? (parsed.profiles as RawProfile[])
    : [];
  const profiles: DevProfile[] = list
    .map((entry) => ({
      label: text(entry.label) || text(entry.email),
      role: text(entry.role),
      email: text(entry.email),
      password: text(entry.password) || sharedPassword,
    }))
    .filter((profile) => profile.email && profile.password);

  return NextResponse.json(
    { configured: true, profiles },
    { headers: { "Cache-Control": "no-store" } },
  );
}
