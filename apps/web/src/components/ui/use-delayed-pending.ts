"use client";

import { useEffect, useRef, useState } from "react";

const SHOW_AFTER_MS = 300;
const HOLD_AT_LEAST_MS = 500;

/**
 * True once work has been running for 300 ms, and then for at least 500 ms,
 * so a fast save never flashes "Saving…" and a slow one never flickers.
 */
export function useDelayedPending(busy: boolean) {
  const [shown, setShown] = useState(false);
  const shownAt = useRef(0);
  useEffect(() => {
    if (busy) {
      const timer = window.setTimeout(() => {
        shownAt.current = Date.now();
        setShown(true);
      }, SHOW_AFTER_MS);
      return () => window.clearTimeout(timer);
    }
    if (!shown) return;
    const left = HOLD_AT_LEAST_MS - (Date.now() - shownAt.current);
    const timer = window.setTimeout(() => setShown(false), Math.max(0, left));
    return () => window.clearTimeout(timer);
  }, [busy, shown]);
  return shown;
}
