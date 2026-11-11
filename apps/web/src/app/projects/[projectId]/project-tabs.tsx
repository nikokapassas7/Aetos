"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type Tab = {
  key: string;
  label: string;
  path: string;
  // Views that sit inside this tab, shown as a second row of links.
  views?: { label: string; path: string }[];
};

const tabs: Tab[] = [
  { key: "overview", label: "Overview", path: "" },
  {
    key: "equipment",
    label: "Equipment",
    path: "/equipment",
    views: [
      { label: "Find equipment", path: "/equipment" },
      { label: "Import schedule", path: "/import" },
    ],
  },
  {
    key: "changes",
    label: "Changes",
    path: "/changes",
    views: [
      { label: "Change review", path: "/changes" },
      { label: "Deliverable impact", path: "/impact" },
    ],
  },
  {
    key: "deliverables",
    label: "Deliverables",
    path: "/delivery",
    views: [
      { label: "Stages and deliverables", path: "/delivery" },
      { label: "Issued packages", path: "/issues" },
    ],
  },
  { key: "visits", label: "Site visits", path: "/visits" },
];

function matches(rest: string, path: string) {
  return rest === path || rest.startsWith(`${path}/`);
}

/** The project's own navigation, shown on every project screen. */
export function ProjectTabs({ projectId }: { projectId: string }) {
  const pathname = usePathname() ?? "";
  const base = `/projects/${projectId}`;
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : "";
  const current =
    tabs.find((tab) =>
      tab.path === ""
        ? rest === "" || rest === "/"
        : [tab.path, ...(tab.views ?? []).map((view) => view.path)].some(
            (path) => matches(rest, path),
          ),
    ) ?? tabs[0];

  return (
    <>
      <nav
        aria-label="Project sections"
        className="mt-6 -mb-px flex gap-1 overflow-x-auto border-b border-border"
      >
        {tabs.map((tab) => {
          const active = tab.key === current.key;
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={cn(
                "shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition",
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
              href={`${base}${tab.path}`}
              key={tab.key}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
      {current.views ? (
        <nav
          aria-label={`${current.label} views`}
          className="mt-3 flex gap-1 overflow-x-auto"
        >
          {current.views.map((view) => {
            const active = matches(rest, view.path);
            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={cn(
                  "h-8 shrink-0 rounded-full px-3 text-[13px] leading-8 font-medium whitespace-nowrap transition",
                  active
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                )}
                href={`${base}${view.path}`}
                key={view.path}
              >
                {view.label}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </>
  );
}
