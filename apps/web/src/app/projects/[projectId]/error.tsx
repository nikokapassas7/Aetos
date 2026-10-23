"use client";

export default function ProjectError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
      <section className="mx-auto max-w-2xl rounded-xl border border-border bg-card p-6">
        <h1 className="text-2xl font-semibold">Couldn’t load this project</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Check your connection and try again. If access has changed, return to
          your project list.
        </p>
        <button
          className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          onClick={reset}
          type="button"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
