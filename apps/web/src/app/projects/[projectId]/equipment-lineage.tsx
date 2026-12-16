"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { formatDate } from "@/lib/format";

export function EquipmentLineage(scope: {
  firmId: Id<"firms">;
  projectId: Id<"projects">;
  equipmentId: Id<"projectEquipment">;
}) {
  const lineage = useQuery(api.projectImport.equipmentLineage, scope);
  if (!lineage) return null;
  if (!lineage.importRows.length && !lineage.visitRows.length)
    return (
      <p className="mt-4 text-xs text-muted-foreground">
        Entered by hand; not linked to an imported schedule row or site visit.
      </p>
    );
  return (
    <section className="mt-4 rounded-xl border border-border p-4 text-sm">
      <h4 className="font-semibold">Source rows</h4>
      <ul className="mt-2 space-y-3">
        {lineage.importRows.map((row) => (
          <li key={row.rowId}>
            <p>
              {row.fileName}, row {row.rowNumber}{" "}
              <span className="text-xs text-muted-foreground">
                · imported {formatDate(row.importedAt)} ·{" "}
                {row.outcome.replace("_", " ")}
              </span>
            </p>
            <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-xs sm:grid-cols-3">
              {row.headers.map((header, index) => (
                <div key={header}>
                  <dt className="text-muted-foreground">{header}</dt>
                  <dd>{row.sourceValues[index] || "—"}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
        {lineage.visitRows.map((row) => (
          <li key={row.linkId}>
            Site visit “{row.visitTitle ?? "Unavailable visit"}”
            {row.rowAvailable
              ? `, row ${row.sourceRowNumber}${row.equipmentTag ? ` (${row.equipmentTag})` : ""}`
              : ", row no longer in the visit list"}
          </li>
        ))}
      </ul>
    </section>
  );
}
