"use client";

import { UserButton, useUser } from "@clerk/nextjs";
import {
  Authenticated,
  AuthLoading,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import {
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  LoaderCircle,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { api } from "../../../../convex/_generated/api";
import { BrandLockup } from "@/components/brand-mark";
import {
  SidebarExpandButton,
  SidebarProjectList,
  useRecentProjects,
  useSidebarOpen,
} from "@/components/sidebar-projects";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button-variants";

export type WorkspaceSection = "home" | "projects" | "team";
export type Crumb = { label: string; href?: string };

// The four roles from the RBAC sheet. Owner and admin are both Enterprise;
// the owner founded the firm.
export const roleLabels = {
  owner: "Enterprise (owner)",
  admin: "Enterprise",
  segment_lead: "Segment Lead",
  lead_engineer: "Lead Engineer",
  engineer: "Engineer / Designer",
} as const;

/**
 * Renders children only for a signed-in account. Loading and signed-out
 * states use the same branded frame so no screen flashes unstyled content.
 */
const signInConfigured = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
  (process.env.NEXT_PUBLIC_CONVEX_URL ||
    (process.env.NODE_ENV !== "production" &&
      process.env.NEXT_PUBLIC_AETOS_PREVIEW_URL)),
);

export function SignedInOnly({ children }: { children: ReactNode }) {
  if (!signInConfigured) {
    return (
      <StatusScreen>
        <h1 className="text-2xl font-semibold tracking-tight">
          Sign-in is not configured
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          This copy of Aetos Flow has no sign-in keys, so no project data is
          shown.
        </p>
      </StatusScreen>
    );
  }
  return (
    <>
      <AuthLoading>
        <StatusScreen>
          <p
            className="flex items-center gap-2 text-sm text-muted-foreground"
            role="status"
          >
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Connecting your account…
          </p>
        </StatusScreen>
      </AuthLoading>
      <Unauthenticated>
        <StatusScreen>
          <h1 className="text-2xl font-semibold tracking-tight">
            Sign in to continue
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Your firm’s projects stay protected until you sign in.
          </p>
          <Link
            className={buttonVariants({ size: "lg", className: "mt-6" })}
            href="/sign-in"
          >
            Sign in
          </Link>
        </StatusScreen>
      </Unauthenticated>
      <Authenticated>{children}</Authenticated>
    </>
  );
}

/** A centered branded card for states that come before the workspace shell. */
export function StatusScreen({
  children,
  account = false,
}: {
  children: ReactNode;
  account?: boolean;
}) {
  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <header className="flex items-center justify-between border-b border-border pb-5">
          <BrandLockup />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            {account ? <UserButton /> : null}
          </div>
        </header>
        <section className="mt-12 rounded-2xl border border-border bg-card p-7 shadow-[var(--shadow-1)] sm:p-10">
          {children}
        </section>
      </div>
    </main>
  );
}

/**
 * The refined Aetos sidebar and header for signed-in screens. Must render
 * inside <Authenticated>; navigation visibility follows the server-reported
 * role, while Convex still enforces every permission.
 */
export function WorkspaceShell({
  active,
  crumbs,
  children,
}: {
  active: WorkspaceSection;
  crumbs: Crumb[];
  children: ReactNode;
}) {
  const workspace = useQuery(api.firms.getMyWorkspace, {});
  const syncProfile = useMutation(api.firms.syncProfile);
  // Once per page load: keep the name colleagues see in step with sign-in.
  useEffect(() => {
    if (workspace) void syncProfile({}).catch(() => undefined);
  }, [workspace?.firmId]); // eslint-disable-line react-hooks/exhaustive-deps
  const projects = useQuery(
    api.preparation.listProjects,
    workspace ? { firmId: workspace.firmId } : "skip",
  );
  const { user } = useUser();
  const pathname = usePathname();
  const { currentId: currentProjectId, recent: recentProjects } =
    useRecentProjects(workspace?.firmId, projects);
  const projectsOpen = useSidebarOpen();
  const canManageTeam =
    workspace?.role === "owner" || workspace?.role === "admin";
  const firmName = workspace?.name ?? "Your firm";

  const navItems: {
    section: WorkspaceSection;
    href: string;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    { section: "home", href: "/", label: "Home", icon: LayoutDashboard },
    {
      section: "projects",
      href: "/projects",
      label: "Projects",
      icon: FolderKanban,
      count: projects?.length,
    },
    ...(canManageTeam
      ? [
          {
            section: "team" as const,
            href: "/firm/members",
            label: "Team",
            icon: UsersRound,
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[248px] flex-col border-r border-border/80 bg-card lg:flex">
        <div className="flex h-[76px] items-center justify-center border-b border-border/70 px-6">
          <Link aria-label="Aetos Flow home" href="/">
            <BrandLockup className="-translate-x-1" />
          </Link>
        </div>

        <div className="px-4 pt-5">
          <div className="flex w-full items-center gap-3 rounded-xl border border-border bg-background px-3 py-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
              {initials(firmName)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-semibold">
                {firmName}
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {workspace ? roleLabels[workspace.role] : "Loading…"}
              </span>
            </span>
          </div>
        </div>

        <nav aria-label="Main navigation" className="px-3 pt-7">
          <p className="px-3 pb-2 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Workspace
          </p>
          {navItems.map((item) => {
            const isActive = item.section === active;
            const expandable = item.section === "projects";
            return (
              <div key={item.href}>
                <div
                  className={`group/row mt-1 flex h-10 items-center rounded-lg text-[13px] transition-colors duration-(--duration-hover) ${
                    isActive
                      ? "bg-primary/[0.08] font-semibold text-primary"
                      : "font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <Link
                    aria-current={
                      isActive && pathname === item.href ? "page" : undefined
                    }
                    className="flex h-full min-w-0 flex-1 items-center gap-3 rounded-lg px-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                    href={item.href}
                  >
                    <item.icon
                      aria-hidden="true"
                      className="size-[17px] shrink-0"
                      strokeWidth={1.9}
                    />
                    <span className="truncate">{item.label}</span>
                    {item.count !== undefined ? (
                      <span className="ml-auto rounded-md bg-secondary px-1.5 py-0.5 text-xs font-semibold text-muted-foreground">
                        {item.count}
                      </span>
                    ) : null}
                  </Link>
                  {expandable ? (
                    <span className="pr-1.5">
                      <SidebarExpandButton
                        controls="sidebar-recent-projects"
                        label="projects"
                        onToggle={projectsOpen.toggle}
                        open={projectsOpen.open}
                      />
                    </span>
                  ) : null}
                </div>
                {expandable && projectsOpen.open && recentProjects ? (
                  <SidebarProjectList
                    currentId={currentProjectId}
                    id="sidebar-recent-projects"
                    projects={recentProjects}
                    reveal={projectsOpen.reveal}
                  />
                ) : null}
              </div>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-border/70 p-4">
          <div className="flex items-center gap-3 px-1">
            <UserButton />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold">
                {user?.fullName ||
                  user?.primaryEmailAddress?.emailAddress ||
                  "Your account"}
              </span>
              <span className="block text-xs text-muted-foreground">
                {workspace ? roleLabels[workspace.role] : ""}
              </span>
            </span>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[248px]">
        <header className="relative flex h-[76px] items-center justify-between overflow-hidden border-b border-border/80 bg-card px-5 sm:px-8 lg:px-10">
          {/* The brand photo is full strength on Home only; elsewhere it recedes
              so the page content has the focus. */}
          <div
            className={`absolute inset-0 bg-[url('/brand/aurora-hero.jpg')] bg-cover bg-[position:85%_52%] ${active === "home" ? "opacity-80" : "opacity-30"}`}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/55 to-background/10" />
          <nav
            aria-label="Breadcrumb"
            className="relative flex min-w-0 items-center gap-2 text-xs text-muted-foreground"
          >
            <Link className="lg:hidden" href="/">
              <BrandLockup />
            </Link>
            <span className="hidden truncate lg:inline">{firmName}</span>
            {crumbs.map((crumb, index) => (
              <span
                className="hidden min-w-0 items-center gap-2 lg:flex"
                key={`${crumb.label}-${index}`}
              >
                <ChevronRight aria-hidden="true" className="size-3.5" />
                {crumb.href && index < crumbs.length - 1 ? (
                  <Link
                    className="truncate hover:text-foreground"
                    href={crumb.href}
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="truncate font-semibold text-foreground">
                    {crumb.label}
                  </span>
                )}
              </span>
            ))}
          </nav>
          <div className="relative flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <span className="lg:hidden">
              <UserButton />
            </span>
          </div>
        </header>

        <nav
          aria-label="Main navigation"
          className="flex gap-1 overflow-x-auto border-b border-border/70 bg-card px-3 py-2 lg:hidden"
        >
          {navItems.map((item) => (
            <Link
              aria-current={item.section === active ? "page" : undefined}
              className={`flex h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-[13px] pointer-coarse:h-11 ${
                item.section === active
                  ? "bg-primary/[0.08] font-semibold text-primary"
                  : "font-medium text-muted-foreground hover:bg-secondary"
              }`}
              href={item.href}
              key={item.href}
            >
              <item.icon aria-hidden="true" className="size-4" />
              {item.label}
            </Link>
          ))}
        </nav>

        <main className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-11">
          {children}
        </main>
      </div>
    </div>
  );
}

function initials(name: string) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase());
  return letters.join("") || "AF";
}

/** Standard page heading inside the shell. */
export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-[13px] font-medium text-muted-foreground">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.04em] sm:text-[2.4rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-3xl text-[13px] leading-6 text-muted-foreground sm:text-sm">
            {description}
          </p>
        ) : null}
      </div>
      {actions}
    </div>
  );
}

/** Shown when a signed-in account has no active firm membership yet. */
export function NoWorkspace() {
  return (
    <StatusScreen account>
      <h1 className="text-2xl font-semibold tracking-tight">
        You’re not part of a firm workspace yet
      </h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        Create your firm’s workspace, or ask your firm administrator for an
        invitation.
      </p>
      <Link
        className={buttonVariants({ size: "lg", className: "mt-6" })}
        href="/"
      >
        Set up a workspace
      </Link>
    </StatusScreen>
  );
}
