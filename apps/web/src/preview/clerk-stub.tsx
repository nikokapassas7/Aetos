"use client";
/**
 * Development-only replacement for @clerk/nextjs, aliased in next.config.ts
 * when AETOS_PREVIEW=1. Signs in a synthetic preview person; never bundled
 * into a production build.
 */
import { useSyncExternalStore, type ReactNode } from "react";
import { PREVIEW_SUBJECT_KEY, previewSubject } from "./preview-client";

const NAMES: Record<string, { name: string; email: string }> = {
  "preview-owner": { name: "Alex Morgan", email: "owner@example.test" },
  "preview-lead": { name: "Priya Shah", email: "lead@example.test" },
  "preview-reviewer": { name: "Sam Okafor", email: "reviewer@example.test" },
  "preview-admin": { name: "Jordan Lee", email: "admin@example.test" },
};

function useSubject() {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      return () => window.removeEventListener("storage", onChange);
    },
    previewSubject,
    () => "preview-owner",
  );
}

export function ClerkProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

const getToken = async () => "preview";
export function useAuth() {
  return {
    isLoaded: true,
    isSignedIn: true,
    userId: "preview",
    orgId: null,
    orgRole: null,
    sessionClaims: null,
    getToken,
  };
}

export function useUser() {
  const subject = useSubject();
  const person = NAMES[subject] ?? NAMES["preview-owner"];
  return {
    isLoaded: true,
    isSignedIn: true,
    user: {
      id: subject,
      fullName: person.name,
      firstName: person.name.split(" ")[0],
      primaryEmailAddress: { emailAddress: person.email },
      publicMetadata: {} as Record<string, unknown>,
      reload: async () => {},
    },
  };
}

export function UserButton() {
  const subject = useSubject();
  return (
    <select
      aria-label="Preview as"
      className="h-8 rounded-full border border-border bg-background px-2 text-xs"
      onChange={(event) => {
        window.localStorage.setItem(PREVIEW_SUBJECT_KEY, event.target.value);
        window.location.reload();
      }}
      value={subject}
    >
      {Object.entries(NAMES).map(([key, person]) => (
        <option key={key} value={key}>
          {person.name}
        </option>
      ))}
    </select>
  );
}

export function SignIn() {
  return <p>Preview mode: you are signed in as a synthetic person.</p>;
}
export const SignUp = SignIn;

/** The dev profile switcher reads this; the preview has no Clerk client, so it stays idle. */
export function useClerk() {
  return { loaded: false, client: null, session: null } as const;
}
