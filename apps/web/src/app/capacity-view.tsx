"use client";

import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { formatDay } from "@/components/ui/panel";
import { cn } from "@/lib/utils";

type Capacity = FunctionReturnType<typeof api.capacity.overview>;
type Person = Capacity["people"][number];

const ROLE: Record<string, string> = {
  owner: "Enterprise",
  admin: "Enterprise",
  segment_lead: "Segment Lead",
  lead_engineer: "Lead Engineer",
  engineer: "Engineer / Designer",
};

const LEVELS = [
  {
    word: "Room",
    range: "under 60%",
    min: 0,
    cell: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
    swatch: "bg-emerald-500/20 border-emerald-500/50",
  },
  {
    word: "Steady",
    range: "60 to 79%",
    min: 60,
    cell: "bg-secondary text-secondary-foreground",
    swatch: "bg-secondary border-border",
  },
  {
    word: "Full",
    range: "80 to 100%",
    min: 80,
    cell: "bg-primary/12 text-primary",
    swatch: "bg-primary/20 border-primary/50",
  },
  {
    word: "Over",
    range: "over 100%",
    min: 101,
    cell: "bg-destructive/12 text-destructive",
    swatch: "bg-destructive/20 border-destructive/50",
  },
] as const;

function level(value: number) {
  return [...LEVELS].reverse().find((l) => value >= l.min)!;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

const NEAR = 4; // "next 4 weeks" for the summary numbers
const GRID = "grid grid-cols-[220px_repeat(8,minmax(0,1fr))] gap-1.5";

/**
 * Capacity planning on Home: each person's booked share of time per week
 * for the next eight weeks, from their project allocations.
 */
export function CapacityView({
  firmId,
  today,
}: {
  firmId: Id<"firms">;
  today: string;
}) {
  const data = useQuery(api.capacity.overview, { firmId, today });
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [need, setNeed] = useState(50);
  const [from, setFrom] = useState(4);
  const [to, setTo] = useState(7);
  const [checked, setChecked] = useState(false);

  if (data === undefined)
    return (
      <p className="mt-8 text-sm text-muted-foreground" role="status">
        Loading capacity…
      </p>
    );

  const self = data.scope === "self";
  const people = data.people;
  if (people.length === 0)
    return (
      <p className="mt-8 text-sm text-muted-foreground">
        Nobody is booked on projects yet. Allocations show up here once people
        have a share of their time on a project.
      </p>
    );

  const near = (p: Person) => p.weeks.slice(0, NEAR);
  const over = people.filter((p) => near(p).some((v) => v > 100));
  const spare =
    people.reduce(
      (sum, p) => sum + near(p).reduce((a, v) => a + Math.max(0, 100 - v), 0),
      0,
    ) /
    (100 * NEAR);

  const span = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const fits = people.filter(
    (p) =>
      p.role !== "segment_lead" &&
      span.every((i) => (p.weeks[i] ?? 0) + need <= 100),
  );
  const pick = checked ? fits[0] : undefined;

  const me = people[0]!;
  const heroes = self
    ? [
        {
          label: "Busiest week",
          value: `${Math.max(...me.weeks)}%`,
          note: `Week of ${formatDay(data.weeks[me.weeks.indexOf(Math.max(...me.weeks))])}`,
          tone: Math.max(...me.weeks) > 100 ? "text-destructive" : "",
        },
        {
          label: "Free time",
          value: `${Math.round(near(me).reduce((a, v) => a + Math.max(0, 100 - v), 0) / NEAR)}%`,
          note: "Average, next 4 weeks",
          tone: near(me).some((v) => v < 100)
            ? "text-emerald-600 dark:text-emerald-400"
            : "",
        },
        {
          label: "Projects",
          value: String(me.projects.length),
          note: "Booked in the next 8 weeks",
          tone: "",
        },
      ]
    : [
        {
          label: "Overbooked",
          value: String(over.length),
          note: over.length
            ? `${over.map((p) => p.name).join(", ")} · next 4 weeks`
            : "Nobody over 100% in the next 4 weeks",
          tone: over.length ? "text-destructive" : "",
        },
        {
          label: "Spare capacity",
          value: `${spare.toFixed(1)} FTE`,
          note: "Average free time, next 4 weeks",
          tone: "text-emerald-600 dark:text-emerald-400",
        },
        {
          label: "Unstaffed projects",
          value: String(data.unstaffed.length),
          note: data.unstaffed.length
            ? `${data.unstaffed.map((p) => p.name).join(", ")} has nobody booked`
            : "Every active project has someone booked",
          tone: data.unstaffed.length
            ? "text-amber-600 dark:text-amber-400"
            : "",
        },
      ];

  return (
    <section aria-label="Capacity" className="mt-6 flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">
        {self
          ? "Your booked time for the next 8 weeks, from your share on each project."
          : `${data.scopeLabel}: booked time for the next 8 weeks, from each person’s share on their projects.`}
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {heroes.map((h) => (
          <div
            className="flex flex-col gap-1 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-[var(--shadow-1)]"
            key={h.label}
          >
            <span className="text-[13px] text-muted-foreground">{h.label}</span>
            <span className={cn("readout text-[28px] leading-[34px]", h.tone)}>
              {h.value}
            </span>
            <span className="text-xs leading-4 text-muted-foreground">
              {h.note}
            </span>
          </div>
        ))}
      </div>

      {self ? null : (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card px-4 py-4 shadow-[var(--shadow-1)] sm:px-5">
          <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-2">
            <span className="font-semibold">Can we take this on?</span>
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
              <span>Needs one person at</span>
              <select
                aria-label="Share of time needed"
                className="h-9 rounded-md border border-input bg-background px-2 text-foreground"
                onChange={(e) => {
                  setNeed(Number(e.target.value));
                  setChecked(false);
                }}
                value={need}
              >
                {[25, 50, 75, 100].map((n) => (
                  <option key={n} value={n}>
                    {n}%
                  </option>
                ))}
              </select>
              <span>from</span>
              <select
                aria-label="First week"
                className="h-9 rounded-md border border-input bg-background px-2 text-foreground"
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setFrom(v);
                  if (to < v) setTo(v);
                  setChecked(false);
                }}
                value={from}
              >
                {data.weeks.map((w, i) => (
                  <option key={w} value={i}>
                    week of {formatDay(w)}
                  </option>
                ))}
              </select>
              <span>to</span>
              <select
                aria-label="Last week"
                className="h-9 rounded-md border border-input bg-background px-2 text-foreground"
                onChange={(e) => {
                  setTo(Number(e.target.value));
                  setChecked(false);
                }}
                value={to}
              >
                {data.weeks.map((w, i) =>
                  i >= from ? (
                    <option key={w} value={i}>
                      week of {formatDay(w)}
                    </option>
                  ) : null,
                )}
              </select>
            </div>
            {checked ? (
              <span
                className="animate-[org-reveal_200ms_var(--ease-out-ui)] text-[13px] text-primary motion-reduce:animate-none"
                role="status"
              >
                {pick
                  ? `Yes. ${pick.name} has room for ${need}% and stays at or under 100%${
                      fits.length > 1
                        ? ` (also ${fits
                            .slice(1, 3)
                            .map((p) => p.name)
                            .join(", ")})`
                        : ""
                    }. Outlined below.`
                  : "Not without overbooking someone. Try a smaller share, other weeks, or borrow from another segment."}
              </span>
            ) : null}
          </div>
          <button
            aria-pressed={checked}
            className={cn(
              "min-h-10 rounded-lg border px-4 text-sm font-medium transition-colors",
              checked
                ? "border-border bg-secondary text-foreground hover:bg-secondary/70"
                : "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
            )}
            onClick={() => setChecked(!checked)}
            type="button"
          >
            {checked ? "Hide" : "Check the team"}
          </button>
        </div>
      )}

      <p className="-mb-3 text-xs text-muted-foreground sm:hidden">
        Swipe sideways for more weeks.
      </p>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]">
        <div className="flex min-w-[820px] flex-col">
          <div
            className={cn(
              GRID,
              "border-b border-border/70 px-3.5 py-3 text-xs text-muted-foreground",
            )}
          >
            <span>Person</span>
            {data.weeks.map((w, i) => (
              <span
                className={cn(
                  "readout text-center",
                  checked && span.includes(i) && "text-primary",
                )}
                key={w}
              >
                {formatDay(w)}
              </span>
            ))}
          </div>
          {people.map((person) => {
            const isOpen = open[person.subject] ?? self;
            const picked = pick?.subject === person.subject;
            return (
              <div className="border-b border-border/70" key={person.subject}>
                <div className={cn(GRID, "items-center px-3.5 py-2")}>
                  <button
                    aria-expanded={isOpen}
                    className="-ml-2 flex min-h-11 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-secondary/60"
                    onClick={() =>
                      setOpen({ ...open, [person.subject]: !isOpen })
                    }
                    type="button"
                  >
                    <ChevronRight
                      aria-hidden="true"
                      className={cn(
                        "size-3.5 shrink-0 text-muted-foreground transition-transform duration-[180ms] motion-reduce:transition-none",
                        isOpen && "rotate-90",
                      )}
                    />
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-semibold text-accent-foreground">
                      {initials(person.name)}
                    </span>
                    <span className="flex min-w-0 flex-col leading-4">
                      <span className="truncate font-medium">
                        {person.name}
                        {person.isMe && !self ? (
                          <span className="ml-1.5 text-xs font-normal text-primary">
                            You
                          </span>
                        ) : null}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {ROLE[person.role] ?? person.role}
                        {data.scope === "company" && person.segments.length
                          ? ` · ${person.segments.join(", ")}`
                          : ""}
                      </span>
                    </span>
                  </button>
                  {person.weeks.map((value, i) => {
                    const l = level(value);
                    return (
                      <span
                        className={cn(
                          "readout flex h-[34px] items-center justify-center rounded-lg text-xs",
                          l.cell,
                          picked && span.includes(i) && "ring-2 ring-ring",
                        )}
                        key={data.weeks[i]}
                        title={`${l.word}: ${value}% booked, week of ${formatDay(data.weeks[i])}`}
                      >
                        {value}%
                      </span>
                    );
                  })}
                </div>
                {isOpen ? (
                  <div className="animate-[org-reveal_200ms_var(--ease-out-ui)] px-3.5 pb-2.5 motion-reduce:animate-none">
                    {person.projects.length === 0 ? (
                      <p className="py-1 pl-[52px] text-[13px] text-muted-foreground">
                        Not booked on any project in these weeks.
                      </p>
                    ) : (
                      person.projects.map((project) => (
                        <div
                          className={cn(GRID, "items-center py-0.5")}
                          key={`${project.projectId}-${project.startDate}`}
                        >
                          <span className="flex min-w-0 items-center gap-1.5 pl-[52px] text-[13px] text-secondary-foreground">
                            {project.canOpen ? (
                              <Link
                                className="truncate hover:text-primary hover:underline"
                                href={`/projects/${project.projectId}`}
                              >
                                {project.name}
                              </Link>
                            ) : (
                              <span className="truncate">{project.name}</span>
                            )}
                            {project.borrowed && project.segment ? (
                              <span className="shrink-0 rounded-sm bg-amber-500/12 px-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                                {project.segment}
                              </span>
                            ) : null}
                          </span>
                          {project.weeks.map((value, i) => (
                            <span
                              className="flex h-[22px] items-center"
                              key={data.weeks[i]}
                            >
                              {value ? (
                                <span
                                  className="readout mx-auto flex h-[22px] items-center justify-center rounded-md bg-accent text-[11px] text-accent-foreground"
                                  style={{ width: `${Math.max(30, value)}%` }}
                                >
                                  {value}
                                </span>
                              ) : null}
                            </span>
                          ))}
                        </div>
                      ))
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
          {checked ? (
            <div
              className={cn(
                GRID,
                "animate-[org-reveal_200ms_var(--ease-out-ui)] items-center bg-primary/[0.05] px-3.5 py-2.5 motion-reduce:animate-none",
              )}
            >
              <span className="pl-[52px] text-[13px] text-primary">
                New work (proposed)
              </span>
              {data.weeks.map((w, i) => (
                <span
                  className={cn(
                    "readout flex h-[30px] items-center justify-center rounded-lg text-xs text-primary",
                    span.includes(i) && "border border-dashed border-ring",
                  )}
                  key={w}
                >
                  {span.includes(i) ? `${need}%` : ""}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        {LEVELS.map((l) => (
          <span className="inline-flex items-center gap-1.5" key={l.word}>
            <span className={cn("size-3.5 rounded-[4px] border", l.swatch)} />
            {l.word}, {l.range}
          </span>
        ))}
      </div>
    </section>
  );
}
