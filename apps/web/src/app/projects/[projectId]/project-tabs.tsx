"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// Sub-pages that live under another tab: impact belongs to change review, and
// lookup and import are views of the register.
const tabs = [
  { key: "home", label: "Home", path: "", also: [] as string[] },
  {
    key: "register",
    label: "Register",
    path: "/register",
    also: ["/equipment", "/import"],
  },
  { key: "changes", label: "Changes", path: "/changes", also: ["/impact"] },
  { key: "delivery", label: "Delivery", path: "/delivery", also: [] },
  { key: "issues", label: "Issues", path: "/issues", also: [] },
  { key: "visits", label: "Site visits", path: "/visits", also: [] },
];

/** The project's own navigation, shown on every project screen. */
export function ProjectTabs({ projectId }: { projectId: string }) {
  const pathname = usePathname() ?? "";
  const base = `/projects/${projectId}`;
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : "";
  const current =
    tabs.find((tab) =>
      tab.path === ""
        ? rest === "" || rest === "/"
        : [tab.path, ...tab.also].some(
            (path) => rest === path || rest.startsWith(`${path}/`),
          ),
    )?.key ?? "home";

  return (
    <nav
      aria-label="Project sections"
      className="mt-6 -mb-px flex gap-1 overflow-x-auto border-b border-border"
    >
      {tabs.map((tab) => {
        const active = tab.key === current;
        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={cn(
              "shrink-0 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition",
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
  );
}
