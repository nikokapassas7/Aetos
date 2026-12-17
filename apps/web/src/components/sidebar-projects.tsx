"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const RECENT_LIMIT = 5;
const recentKey = (firmId: string) => `aetos.recentProjects.${firmId}`;
const openKey = "aetos.sidebar.projectsOpen";

type ProjectLink = {
  _id: string;
  name: string;
  number?: string;
  createdAt: number;
};

const storeEvent = "aetos-sidebar-store";

function subscribeStore(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(storeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(storeEvent, onChange);
  };
}

function readItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode or full storage: not remembered, still works now.
  }
  window.dispatchEvent(new Event(storeEvent));
}

/** One localStorage string, re-read when it changes in any tab. */
function useStoredItem(key: string | undefined) {
  return useSyncExternalStore(
    subscribeStore,
    () => (key ? readItem(key) : null),
    () => null,
  );
}

function parseList(raw: string | null): string[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

/**
 * The five most recent projects under the sidebar's Projects item: the ones
 * this person opened last on this device, topped up with the newest projects.
 */
export function useRecentProjects(
  firmId: string | undefined,
  projects: ProjectLink[] | undefined,
) {
  const pathname = usePathname();
  const currentId = pathname.match(/^\/projects\/([^/]+)/)?.[1];
  const key = firmId ? recentKey(firmId) : undefined;
  const raw = useStoredItem(key);
  const known = Boolean(
    currentId && projects?.some((project) => project._id === currentId),
  );

  // Remember the project being viewed (an external store, so no setState).
  useEffect(() => {
    if (!key || !currentId || !known) return;
    const list = parseList(readItem(key));
    if (list[0] === currentId) return;
    writeItem(
      key,
      JSON.stringify(
        [currentId, ...list.filter((id) => id !== currentId)].slice(0, 20),
      ),
    );
  }, [key, currentId, known]);

  const recent = useMemo(() => {
    if (!projects) return undefined;
    const byId = new Map(projects.map((project) => [project._id, project]));
    const list: ProjectLink[] = [];
    for (const id of parseList(raw)) {
      const project = byId.get(id);
      if (project) list.push(project);
      if (list.length === RECENT_LIMIT) return list;
    }
    const newest = [...projects].sort((a, b) => b.createdAt - a.createdAt);
    for (const project of newest) {
      if (list.length === RECENT_LIMIT) break;
      if (!list.includes(project)) list.push(project);
    }
    return list;
  }, [projects, raw]);

  return { currentId, recent };
}

/** Whether the Projects item is open; remembered per device, starts open. */
export function useSidebarOpen() {
  const open = useStoredItem(openKey) !== "closed";
  // Only a click reveals the list with motion; page loads show it at rest.
  const [clicked, setClicked] = useState(false);
  const toggle = () => {
    setClicked(!open);
    writeItem(openKey, open ? "closed" : "open");
  };
  return { open, toggle, reveal: open && clicked };
}

export function SidebarProjectList({
  id,
  projects,
  currentId,
  reveal = false,
}: {
  id: string;
  projects: ProjectLink[];
  currentId?: string;
  /** Wipe the list open (after a click). Closing is instant. */
  reveal?: boolean;
}) {
  if (!projects.length) {
    return (
      <p
        className={cn(
          "py-1.5 pr-3 pl-11 text-xs text-muted-foreground",
          reveal && "reveal-wipe",
        )}
        id={id}
      >
        No projects yet
      </p>
    );
  }
  return (
    <ul
      aria-label="Recent projects"
      className={cn("mt-0.5 mb-1", reveal && "reveal-wipe")}
      id={id}
    >
      {projects.map((project) => {
        const current = project._id === currentId;
        return (
          <li key={project._id}>
            <Link
              aria-current={current ? "page" : undefined}
              className={cn(
                "relative flex h-8 items-center gap-2 rounded-lg pr-3 pl-11 text-[13px] transition-colors duration-(--duration-hover) pointer-coarse:h-10",
                current
                  ? "font-semibold text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
              href={`/projects/${project._id}`}
              title={project.name}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-1/2 left-[21px] h-4 w-px -translate-y-1/2",
                  current ? "bg-primary" : "bg-border",
                )}
              />
              <span className="min-w-0 flex-1 truncate">{project.name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The chevron that opens and closes a sidebar item's children. */
export function SidebarExpandButton({
  open,
  onToggle,
  controls,
  label,
}: {
  open: boolean;
  onToggle: () => void;
  controls: string;
  label: string;
}) {
  return (
    <button
      aria-controls={controls}
      aria-expanded={open}
      aria-label={open ? `Hide recent ${label}` : `Show recent ${label}`}
      className="relative grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors duration-(--duration-hover) hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:after:absolute pointer-coarse:after:-inset-2 pointer-coarse:after:content-['']"
      onClick={onToggle}
      type="button"
    >
      <ChevronDown
        aria-hidden="true"
        className={cn("size-4", open ? "" : "-rotate-90")}
      />
    </button>
  );
}
