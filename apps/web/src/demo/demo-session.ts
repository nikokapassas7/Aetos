/**
 * Hosted sales demo (NEXT_PUBLIC_AETOS_DEMO_SITE=1): the chosen demo person
 * and their short-lived backend token. No passwords: the demo backend signs a
 * token for whichever synthetic person the visitor picks
 * (convex/demoAuth.ts).
 */
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../convex/_generated/api";

export type DemoProfileKey =
  "enterprise" | "segmentLead" | "leadEngineer" | "engineer";

export type DemoProfile = {
  key: DemoProfileKey;
  subject: string;
  name: string;
  role: string;
  email: string;
  summary: string;
};

// Same people as convex/demoSeed.ts.
export const DEMO_PROFILES: readonly DemoProfile[] = [
  {
    key: "enterprise",
    subject: "preview-owner",
    name: "Alex Morgan",
    role: "Enterprise",
    email: "owner@example.test",
    summary: "Sees every project and segment, and manages the team.",
  },
  {
    key: "segmentLead",
    subject: "preview-admin",
    name: "Jordan Lee",
    role: "Segment Lead",
    email: "admin@example.test",
    summary: "Runs a segment: edits its projects and approves changes.",
  },
  {
    key: "leadEngineer",
    subject: "preview-lead",
    name: "Priya Shah",
    role: "Lead Engineer",
    email: "lead@example.test",
    summary: "Keeps the equipment record and approves changes after baseline.",
  },
  {
    key: "engineer",
    subject: "preview-reviewer",
    name: "Sam Okafor",
    role: "Engineer / Designer",
    email: "reviewer@example.test",
    summary:
      "Works on assigned projects; changes after baseline need approval.",
  },
];

const STORAGE_KEY = "aetos-demo-profile";
const COOKIE = "aetos_demo_profile";
const EVENT = "aetos-demo-profile";

export function profileFor(key: string | null | undefined) {
  return DEMO_PROFILES.find((profile) => profile.key === key) ?? null;
}

export function readProfileKey(): DemoProfileKey | null {
  try {
    return profileFor(window.localStorage.getItem(STORAGE_KEY))?.key ?? null;
  } catch {
    return null;
  }
}

export function subscribeProfile(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

let cached: {
  profile: DemoProfileKey;
  token: string;
  expiresAt: number;
} | null = null;

function writeCookie(value: string | null) {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  // Read by the server proxy only to send signed-out visitors to the picker.
  document.cookie = value
    ? `${COOKIE}=${value}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax${secure}`
    : `${COOKIE}=; path=/; max-age=0; samesite=lax${secure}`;
}

/** Sign in as a demo person: checks the backend accepts it, then stores it. */
export async function chooseProfile(key: DemoProfileKey) {
  cached = null;
  await fetchToken(key);
  window.localStorage.setItem(STORAGE_KEY, key);
  writeCookie(key);
  window.dispatchEvent(new Event(EVENT));
}

export function leaveDemo() {
  cached = null;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked: the cookie below still signs the visitor out.
  }
  writeCookie(null);
  window.dispatchEvent(new Event(EVENT));
}

async function fetchToken(profile: DemoProfileKey) {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) throw new Error("The demo backend is not configured.");
  const client = new ConvexHttpClient(url);
  const result = await client.mutation(api.demoAuth.signIn, { profile });
  cached = { profile, ...result };
  return result.token;
}

/** Current person's token, refreshed a minute before it expires. */
export async function demoToken(forceRefresh = false) {
  const profile = readProfileKey();
  if (!profile) return null;
  if (
    !forceRefresh &&
    cached?.profile === profile &&
    cached.expiresAt - 60_000 > Date.now()
  )
    return cached.token;
  return fetchToken(profile);
}
