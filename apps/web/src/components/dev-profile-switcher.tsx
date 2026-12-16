"use client";

/**
 * Development-only side tab that signs in as one of the synthetic test
 * logins listed in apps/web/dev-profiles.local.json (served by
 * /api/dev/profiles). Rendered only by `next dev`; production builds drop
 * it and the route answers 404.
 */
import { useClerk, useUser } from "@clerk/nextjs";
import { LoaderCircle, UserRoundCog, X } from "lucide-react";
import { useCallback, useState } from "react";

type DevProfile = {
  label: string;
  role: string;
  email: string;
  password: string;
};

type Listing =
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "ready"; configured: boolean; profiles: DevProfile[] };

function errorText(error: unknown) {
  const clerkErrors = (
    error as { errors?: { longMessage?: string; message?: string }[] }
  )?.errors;
  if (clerkErrors?.length)
    return (
      clerkErrors[0].longMessage ?? clerkErrors[0].message ?? "Sign-in failed."
    );
  return error instanceof Error ? error.message : "Sign-in failed.";
}

export function DevProfileSwitcher() {
  const clerk = useClerk();
  const { user } = useUser();
  const [open, setOpen] = useState(false);
  const [listing, setListing] = useState<Listing>({ state: "loading" });
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/dev/profiles", { cache: "no-store" });
      const body = (await response.json()) as {
        configured: boolean;
        profiles: DevProfile[];
        error?: string;
      };
      if (body.error) setListing({ state: "error", message: body.error });
      else setListing({ state: "ready", ...body });
    } catch {
      setListing({ state: "error", message: "Could not load test profiles." });
    }
  }, []);

  const currentEmail = user?.primaryEmailAddress?.emailAddress?.toLowerCase();

  async function switchTo(profile: DevProfile) {
    if (!clerk.loaded || !clerk.client) return;
    setBusy(profile.email);
    setProblem(null);
    try {
      // A no-op callback keeps signOut from navigating away mid-switch.
      if (clerk.session) await clerk.signOut(() => undefined);
      let attempt = await clerk.client.signIn.create({
        identifier: profile.email,
        password: profile.password,
      });
      // Clerk's new-device check emails a code. Its "+clerk_test" addresses
      // never receive mail and accept the fixed development code 424242.
      if (
        (attempt.status === "needs_client_trust" ||
          attempt.status === "needs_second_factor") &&
        profile.email.includes("+clerk_test@")
      ) {
        await attempt.prepareSecondFactor({ strategy: "email_code" });
        attempt = await attempt.attemptSecondFactor({
          strategy: "email_code",
          code: "424242",
        });
      }
      if (attempt.status !== "complete" || !attempt.createdSessionId) {
        setProblem(
          `${profile.label} needs an extra sign-in step (${attempt.status ?? "unknown"}). Finish it on the normal sign-in form.`,
        );
        // Full page load: Clerk's form must remount with the email filled in.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(
          `/sign-in?email=${encodeURIComponent(profile.email)}`,
        );
        return;
      }
      await clerk.setActive({ session: attempt.createdSessionId });
      // Full reload so every query and cache starts fresh as the new person.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch (error) {
      setProblem(`${profile.label}: ${errorText(error)}`);
      setBusy(null);
    }
  }

  return (
    <div className="fixed top-1/2 left-0 z-[60] flex -translate-y-1/2 items-center">
      {open ? (
        <aside
          aria-label="Test profiles (development only)"
          className="ml-2 w-72 max-w-[calc(100vw-1rem)] rounded-xl border border-border bg-card p-4 text-card-foreground shadow-[var(--shadow-1)]"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">Test profiles</p>
              <p className="text-xs text-muted-foreground">
                Development only. Click to sign in.
              </p>
            </div>
            <button
              aria-label="Close test profiles"
              className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              onClick={() => setOpen(false)}
              type="button"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>

          <div className="mt-3 space-y-1.5">
            {listing.state === "loading" ? (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <LoaderCircle
                  aria-hidden="true"
                  className="size-3.5 animate-spin"
                />
                Loading…
              </p>
            ) : listing.state === "error" ? (
              <p className="text-xs text-destructive">{listing.message}</p>
            ) : !listing.configured || listing.profiles.length === 0 ? (
              <p className="text-xs leading-5 text-muted-foreground">
                No test profiles yet. Copy{" "}
                <code>apps/web/dev-profiles.example.json</code> to{" "}
                <code>apps/web/dev-profiles.local.json</code> and add the
                passwords.
              </p>
            ) : (
              listing.profiles.map((profile) => {
                const current = profile.email.toLowerCase() === currentEmail;
                return (
                  <button
                    className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition hover:bg-muted disabled:opacity-60 ${
                      current ? "border-primary" : "border-border"
                    }`}
                    disabled={busy !== null || current}
                    key={profile.email}
                    onClick={() => void switchTo(profile)}
                    type="button"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {profile.label}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {profile.role ? `${profile.role} · ` : ""}
                        {profile.email}
                      </span>
                    </span>
                    {busy === profile.email ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 shrink-0 animate-spin"
                      />
                    ) : current ? (
                      <span className="shrink-0 text-xs text-primary">
                        Current
                      </span>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
          {problem ? (
            <p className="mt-3 text-xs leading-5 text-destructive" role="alert">
              {problem}
            </p>
          ) : null}
        </aside>
      ) : (
        <button
          aria-label="Open test profiles"
          className="flex items-center gap-1.5 rounded-r-lg border border-l-0 border-border bg-card px-1.5 py-3 text-xs font-medium text-muted-foreground shadow-[var(--shadow-1)] [writing-mode:vertical-rl] hover:text-foreground"
          onClick={() => {
            setOpen(true);
            void load();
          }}
          type="button"
        >
          <UserRoundCog aria-hidden="true" className="size-4 rotate-90" />
          Test profiles
        </button>
      )}
    </div>
  );
}
