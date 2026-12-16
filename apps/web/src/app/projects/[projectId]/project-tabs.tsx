"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type Tab = {
  key: string;
  label: string;
  path: string;
  // Other screens that belong to this tab, such as Import under Equipment.
  includes?: string[];
};

const tabs: Tab[] = [
  { key: "overview", label: "Overview", path: "" },
  {
    key: "equipment",
    label: "Equipment",
    path: "/equipment",
    includes: ["/import", "/register"],
  },
  { key: "changes", label: "Changes", path: "/changes", includes: ["/impact"] },
  {
    key: "deliverables",
    label: "Deliverables",
    path: "/delivery",
    includes: ["/issues"],
  },
  { key: "visits", label: "Site visits", path: "/visits" },
];

function matches(rest: string, path: string) {
  return rest === path || rest.startsWith(`${path}/`);
}

/** The tab a project path belongs to. */
export function currentTab(projectId: string, pathname: string): Tab {
  const base = `/projects/${projectId}`;
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : "";
  return (
    tabs.find((tab) =>
      tab.path === ""
        ? rest === "" || rest === "/"
        : [tab.path, ...(tab.includes ?? [])].some((path) =>
            matches(rest, path),
          ),
    ) ?? tabs[0]
  );
}

/**
 * The project's own navigation, the same on every project screen. The
 * current tab's buttons sit at the right end, in the slot passed back.
 */
export function ProjectTabs({
  projectId,
  actionSlot,
}: {
  projectId: string;
  actionSlot?: (element: HTMLElement | null) => void;
}) {
  const pathname = usePathname() ?? "";
  const base = `/projects/${projectId}`;
  const current = currentTab(projectId, pathname);

  return (
    <div className="mt-6 flex flex-col gap-3 border-b border-border lg:h-12 lg:flex-row lg:items-end lg:justify-between">
      <nav
        aria-label="Project sections"
        className="-mb-px flex gap-1 overflow-x-auto"
      >
        {tabs.map((tab) => {
          const active = tab.key === current.key;
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={cn(
                "shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors duration-(--duration-hover) pointer-coarse:py-3.5",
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
      <div
        className="flex min-h-9 flex-wrap items-center gap-2 pb-3 empty:hidden lg:justify-end lg:self-center lg:pb-0 lg:empty:flex"
        ref={actionSlot}
      />
    </div>
  );
}
