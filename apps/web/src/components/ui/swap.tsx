"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Matches the .swap-out animation in globals.css. */
const SWAP_MS = 150;

/**
 * Cross-fades its content through a small blur whenever `swapKey` changes,
 * so an icon or label swap reads as a morph instead of a glitch. The first
 * render shows at once; only changes animate.
 */
export function Swap({
  swapKey,
  children,
  className,
}: {
  swapKey: string;
  children: ReactNode;
  className?: string;
}) {
  const [current, setCurrent] = useState({ key: swapKey, node: children });
  const [previous, setPrevious] = useState<typeof current | null>(null);
  if (current.key !== swapKey) {
    setPrevious(current);
    setCurrent({ key: swapKey, node: children });
  }
  useEffect(() => {
    if (!previous) return;
    const timer = window.setTimeout(() => setPrevious(null), SWAP_MS);
    return () => window.clearTimeout(timer);
  }, [previous]);
  const item = `col-start-1 row-start-1 inline-flex items-center justify-center [gap:inherit] ${className ?? ""}`;
  return (
    <span className="inline-grid place-items-center [gap:inherit]">
      {previous ? (
        <span
          aria-hidden="true"
          className={`${item} swap-out`}
          key={previous.key}
        >
          {previous.node}
        </span>
      ) : null}
      <span className={`${item} ${previous ? "swap-in" : ""}`} key={swapKey}>
        {children}
      </span>
    </span>
  );
}
