import { Suspense } from "react";
import { EquipmentLookup } from "./equipment-lookup";

export default function EquipmentLookupPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-background px-5 py-10 text-sm text-muted-foreground">
          <p role="status">Loading equipment lookup…</p>
        </main>
      }
    >
      <EquipmentLookup />
    </Suspense>
  );
}
