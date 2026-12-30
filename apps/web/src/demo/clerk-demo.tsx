"use client";
/**
 * Hosted sales demo replacement for @clerk/nextjs, aliased in next.config.ts
 * when AETOS_DEMO_SITE=1. Visitors pick a synthetic person instead of signing
 * in; there are no passwords and no sign-up.
 */
import { Check, ChevronRight, LoaderCircle, LogOut } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import {
  DEMO_PROFILES,
  type DemoProfileKey,
  chooseProfile,
  demoToken,
  leaveDemo,
  profileFor,
  readProfileKey,
  subscribeProfile,
} from "./demo-session";

const LOADING = "loading";

function useProfileKey() {
  const key = useSyncExternalStore(
    subscribeProfile,
    () => readProfileKey() ?? "",
    () => LOADING,
  );
  return key === LOADING ? undefined : key || null;
}

export function ClerkProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

const getToken = async (options?: { skipCache?: boolean }) =>
  demoToken(options?.skipCache ?? false);

export function useAuth() {
  const key = useProfileKey();
  const profile = profileFor(key);
  return {
    isLoaded: key !== undefined,
    isSignedIn: Boolean(profile),
    userId: profile?.subject ?? null,
    sessionId: profile ? `demo-${profile.key}` : null,
    orgId: null,
    orgRole: null,
    sessionClaims: null,
    getToken,
  };
}

export function useUser() {
  const key = useProfileKey();
  const profile = profileFor(key);
  return {
    isLoaded: key !== undefined,
    isSignedIn: Boolean(profile),
    user: profile
      ? {
          id: profile.subject,
          fullName: profile.name,
          firstName: profile.name.split(" ")[0],
          primaryEmailAddress: { emailAddress: profile.email },
          publicMetadata: {} as Record<string, unknown>,
          reload: async () => {},
        }
      : null,
  };
}

export function useClerk() {
  return {
    loaded: true,
    client: null,
    session: null,
    signOut: async () => leaveDemo(),
  } as const;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
}

async function switchTo(key: DemoProfileKey) {
  await chooseProfile(key);
  // Full reload so every query and cache starts fresh as the new person.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/");
}

/** Avatar menu: switch demo person or leave the demo. */
export function UserButton() {
  const key = useProfileKey();
  const current = profileFor(key);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<DemoProfileKey | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === "Escape"
          : !root.current?.contains(event.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  if (!current) return null;

  return (
    <div className="relative" ref={root}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Signed in as ${current.name}. Switch demo person`}
        className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        {initials(current.name)}
      </button>
      {open ? (
        <div
          className="absolute z-50 w-72 rounded-xl border border-border bg-card p-2 text-card-foreground shadow-[var(--shadow-1)] max-lg:top-10 max-lg:right-0 lg:bottom-10 lg:left-0"
          role="menu"
        >
          <p className="px-2 pt-1 pb-2 text-xs text-muted-foreground">
            Explore the demo as
          </p>
          {DEMO_PROFILES.map((profile) => {
            const isCurrent = profile.key === current.key;
            return (
              <button
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-muted disabled:opacity-60"
                disabled={busy !== null}
                key={profile.key}
                onClick={() => {
                  if (isCurrent) return setOpen(false);
                  setBusy(profile.key);
                  setProblem(null);
                  void switchTo(profile.key).catch(() => {
                    setBusy(null);
                    setProblem("Couldn’t switch. Try again.");
                  });
                }}
                role="menuitem"
                type="button"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {profile.name}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {profile.role}
                  </span>
                </span>
                {busy === profile.key ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                ) : isCurrent ? (
                  <Check aria-hidden="true" className="size-4 text-primary" />
                ) : null}
              </button>
            );
          })}
          {problem ? (
            <p className="px-2 py-1 text-xs text-destructive" role="alert">
              {problem}
            </p>
          ) : null}
          <div className="mt-1 border-t border-border pt-1">
            <button
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              onClick={() => {
                leaveDemo();
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                window.location.assign("/sign-in");
              }}
              role="menuitem"
              type="button"
            >
              <LogOut aria-hidden="true" className="size-4" />
              Back to the start
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** The demo's front door: pick who to explore as. */
// Accepts (and ignores) the props the sign-in page passes to Clerk.
export function SignIn(props: Record<string, unknown>) {
  void props;
  const [busy, setBusy] = useState<DemoProfileKey | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <section className="w-full rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-[var(--shadow-1)] sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">
        Explore Aetos Flow
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Pick a person to look around as. Everything here is sample data for a
        made-up firm, Northline Engineering. Each person sees and can do
        different things, and you can switch at any time.
      </p>
      <div className="mt-6 grid gap-2">
        {DEMO_PROFILES.map((profile) => (
          <button
            className="flex w-full items-center gap-4 rounded-xl border border-border px-4 py-3 text-left transition-colors hover:border-primary hover:bg-muted disabled:opacity-60"
            disabled={busy !== null}
            key={profile.key}
            onClick={() => {
              setBusy(profile.key);
              setProblem(null);
              void switchTo(profile.key).catch(() => {
                setBusy(null);
                setProblem(
                  "The demo couldn’t start just now. Please try again in a moment.",
                );
              });
            }}
            type="button"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {initials(profile.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{profile.name}</span>
              <span className="block text-xs font-medium text-primary">
                {profile.role}
              </span>
              <span className="block text-sm text-muted-foreground">
                {profile.summary}
              </span>
            </span>
            {busy === profile.key ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-5 shrink-0 animate-spin"
              />
            ) : (
              <ChevronRight
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground"
              />
            )}
          </button>
        ))}
      </div>
      {problem ? (
        <p className="mt-4 text-sm text-destructive" role="alert">
          {problem}
        </p>
      ) : null}
      <p className="mt-6 text-xs leading-5 text-muted-foreground">
        No account needed. Changes you make are visible to other demo visitors
        and are reset every night. Aetos Flow is made by Aetos Labs.
      </p>
    </section>
  );
}
export const SignUp = SignIn;
