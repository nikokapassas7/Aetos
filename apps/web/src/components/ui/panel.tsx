import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** The standard working card: a title row, optional action, then content. */
export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-border bg-card shadow-[var(--shadow-1)]",
        className,
      )}
    >
      {title || action ? (
        <header className="flex items-start justify-between gap-4 border-b border-border/70 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}
      <div className={cn("px-5 py-4 sm:px-6", bodyClassName)}>{children}</div>
    </section>
  );
}

/** A quiet "See all" style link used in panel headers. */
export function PanelLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline"
      href={href}
    >
      {children}
      <ArrowRight aria-hidden="true" className="size-3.5" />
    </Link>
  );
}

const statTones = {
  neutral: "text-foreground",
  attention: "text-amber-600 dark:text-amber-400",
  danger: "text-destructive",
  good: "text-emerald-600 dark:text-emerald-400",
} as const;

/** A key number. Links when it leads somewhere that owns the work. */
export function Stat({
  value,
  label,
  note,
  tone = "neutral",
  href,
}: {
  value: number | string;
  label: string;
  note?: ReactNode;
  tone?: keyof typeof statTones;
  href?: string;
}) {
  const body = (
    <>
      <p
        className={cn(
          "text-[2rem] leading-none font-semibold tracking-[-0.03em] tabular-nums",
          statTones[tone],
        )}
      >
        {value}
      </p>
      <p className="mt-3 text-sm font-medium">{label}</p>
      {note ? (
        <p className="mt-0.5 text-[13px] text-muted-foreground">{note}</p>
      ) : null}
    </>
  );
  const className =
    "block rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-1)]";
  return href ? (
    <Link className={cn(className, "card-link")} href={href}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

const pillTones = {
  neutral: "border-border bg-secondary text-secondary-foreground",
  info: "border-primary/25 bg-primary/10 text-primary",
  attention:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  danger: "border-destructive/30 bg-destructive/10 text-destructive",
  good: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
} as const;

/** A status label. Always text, never colour alone. */
export function Pill({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof pillTones;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        pillTones[tone],
      )}
    >
      {children}
    </span>
  );
}

/** Calm empty state with one clear next step. */
export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border px-5 py-8 text-center">
      <p className="text-sm font-semibold">{title}</p>
      {children ? (
        <div className="mx-auto mt-1 max-w-md text-[13px] leading-6 text-muted-foreground">
          {children}
        </div>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});
const dateFormatYear = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** Formats a calendar date (YYYY-MM-DD) without time-zone drift. */
export function formatDay(date: string | undefined, withYear = false) {
  if (!date) return "";
  const [y, m, d] = date.split("-").map(Number);
  const value = new Date(y, (m ?? 1) - 1, d ?? 1);
  return (withYear ? dateFormatYear : dateFormat).format(value);
}

/** Today as a local calendar date (YYYY-MM-DD). */
export function localToday() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Whole days from today to a calendar date (negative when past). */
export function daysFrom(today: string, date: string) {
  const toUtc = (value: string) => {
    const [y, m, d] = value.split("-").map(Number);
    return Date.UTC(y, (m ?? 1) - 1, d ?? 1);
  };
  return Math.round((toUtc(date) - toUtc(today)) / 86_400_000);
}
