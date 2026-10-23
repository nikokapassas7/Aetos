"use client";

import { BrandLockup } from "@/components/brand-mark";

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-[60vh] place-items-center bg-background px-6 py-12 text-foreground">
      <section className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 shadow-sm">
        <BrandLockup />
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">
          We couldn’t load this page
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Check your connection, then try again. If the problem continues, sign
          out and back in.
        </p>
        <button
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          onClick={reset}
          type="button"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
