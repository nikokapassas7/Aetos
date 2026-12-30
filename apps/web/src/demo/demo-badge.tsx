"use client";
/** Small corner note on every page of the hosted demo. */
export function DemoBadge() {
  return (
    <p className="pointer-events-none fixed max-sm:hidden right-3 bottom-3 z-40 rounded-lg border border-border bg-card/90 px-2.5 py-1 text-[11px] text-muted-foreground shadow-[var(--shadow-1)] backdrop-blur">
      Demo · sample data · resets nightly
    </p>
  );
}
