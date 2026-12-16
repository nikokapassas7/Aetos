"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/** Matches --duration-modal-exit in globals.css. */
const MODAL_EXIT_MS = 160;

export const inputClass =
  "mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40";

/** A native modal dialog: focus trap, Escape to close, backdrop. */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Keep the content on screen while the dialog fades out, then drop it so
  // the next open starts with a fresh form.
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
    if (open) return;
    const timer = window.setTimeout(() => setShown(false), MODAL_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [open]);
  return (
    <dialog
      aria-labelledby={titleId}
      className={`motion-modal m-auto max-h-[90vh] ${wide ? "w-[min(46rem,calc(100vw-2rem))]" : "w-[min(32rem,calc(100vw-2rem))]"} rounded-2xl border border-border bg-card p-0 text-foreground shadow-[var(--shadow-1)] backdrop:bg-black/45 backdrop:backdrop-blur-[2px]`}
      onClose={onClose}
      ref={ref}
    >
      {shown ? (
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold" id={titleId}>
                {title}
              </h2>
              {description ? (
                <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
                  {description}
                </p>
              ) : null}
            </div>
            <button
              aria-label="Close"
              className="relative grid size-8 place-items-center rounded-lg pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5 pointer-coarse:after:content-[''] text-muted-foreground hover:bg-secondary hover:text-foreground"
              onClick={onClose}
              type="button"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
          <div className="mt-5">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}
