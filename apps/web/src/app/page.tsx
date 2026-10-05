import { BackendStatus } from "./backend-status";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12 sm:py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Site Visit</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Mechanical site surveys, from capture to deliverable.
      </p>

      <p className="mt-8 max-w-prose text-sm leading-6">
        This web workspace will handle survey preparation, evidence review, and
        exports. A React Native app for field capture is planned.
      </p>

      <section
        className="mt-10 border-t border-border pt-6"
        role="region"
        aria-labelledby="status-heading"
      >
        <h2 id="status-heading" className="text-sm font-semibold">
          Foundation status
        </h2>
        <div className="mt-3 text-sm">
          <BackendStatus />
        </div>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Sign-in and project workflows are not built yet.
        </p>
      </section>
    </main>
  );
}

