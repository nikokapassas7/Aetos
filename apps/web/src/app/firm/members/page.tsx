import Link from "next/link";
import { BrandLockup } from "@/components/brand-mark";
import { MembersWorkspace } from "./members-workspace";

export default function FirmMembersPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-5 py-10 text-foreground">
        <section className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-1)]">
          <BrandLockup />
          <h1 className="mt-8 text-2xl font-semibold">Team access</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Team management is available after sign-in is connected. This sample
            preview does not include account or firm membership data.
          </p>
          <Link
            className="mt-6 inline-flex rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
            href="/"
          >
            Return to dashboard
          </Link>
        </section>
      </main>
    );
  }

  return <MembersWorkspace />;
}
