// Milestone names and the project phase shown on the project home. The phase
// is never stored: it is the earliest milestone still to be done.

export type MilestoneKind =
  | "permit"
  | "tender"
  | "ifc"
  | "client_review"
  | "stage_end"
  | "coordination_meeting"
  | "substantial_completion"
  | "other"
  | "custom";

export const kindLabels: Record<MilestoneKind, string> = {
  permit: "Permit",
  tender: "Tender",
  ifc: "IFC",
  client_review: "Client review",
  stage_end: "Stage end",
  coordination_meeting: "Coordination meeting",
  substantial_completion: "Substantial completion",
  other: "Other",
  custom: "Custom",
};

export const builtInKinds = (Object.keys(kindLabels) as MilestoneKind[]).filter(
  (kind) => kind !== "custom",
);

type PhaseInput = {
  kind: MilestoneKind;
  customLabel?: string;
  title: string;
  date: string;
  status: "planned" | "done" | "cancelled";
  stageName?: string;
};

export function milestoneTypeName(
  milestone: Pick<PhaseInput, "kind" | "customLabel">,
) {
  return milestone.kind === "custom"
    ? milestone.customLabel || kindLabels.custom
    : kindLabels[milestone.kind];
}

// Meetings and "other" dates do not make a phase.
const NOT_A_PHASE: MilestoneKind[] = ["coordination_meeting", "other"];

export function currentPhase(milestones: PhaseInput[]) {
  const live = milestones.filter((m) => m.status !== "cancelled");
  if (live.length === 0) return { label: "No milestones set", next: undefined };
  const next = live
    .filter((m) => m.status === "planned" && !NOT_A_PHASE.includes(m.kind))
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!next) return { label: "All milestones done", next: undefined };
  const name =
    next.kind === "stage_end"
      ? (next.stageName ?? next.title)
      : milestoneTypeName(next);
  return { label: `${name} phase`, next };
}
