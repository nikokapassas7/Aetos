type BrandMarkProps = {
  className?: string;
  title?: string;
};

/** The supplied Aetos eagle mark, kept as a single source asset. */
export function BrandMark({ className = "", title = "Aetos" }: BrandMarkProps) {
  return (
    <span
      aria-label={title || undefined}
      aria-hidden={title === ""}
      className={className}
      role={title ? "img" : undefined}
      style={{
        aspectRatio: "74 / 68",
        backgroundColor: "currentColor",
        mask: "url('/brand/aetos-mark.svg') center / contain no-repeat",
        WebkitMask: "url('/brand/aetos-mark.svg') center / contain no-repeat",
      }}
    />
  );
}

export function BrandLockup({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex h-9 items-center justify-center gap-2.5 ${className}`}
    >
      <BrandMark className="h-9 w-[39px] shrink-0 text-foreground" title="" />
      <span className="flex h-full items-center gap-1.5 whitespace-nowrap leading-none">
        <span className="text-[16px] font-bold tracking-[-0.035em] text-foreground">
          Aetos
        </span>
        <span aria-hidden="true" className="text-sm text-muted-foreground">
          |
        </span>
        <span className="text-[16px] font-normal tracking-[-0.035em] text-secondary-foreground">
          Flow
        </span>
      </span>
    </span>
  );
}
