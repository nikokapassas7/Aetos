"use client";

/**
 * Small Web Animations helpers for the few changes CSS transitions can't do:
 * animating between two measured heights, and collapsing an element away
 * before it unmounts. Timings match the motion tokens in globals.css.
 */

export const EASE_OUT_UI = "cubic-bezier(0.32, 0.72, 0, 1)";
export const MOVE_MS = 240;
/** How long a success confirmation holds before it leaves. */
export const CONFIRM_HOLD_MS = 1600;

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Animates an element from a height it had before a re-render to its new one. */
export function morphHeight(el: HTMLElement, from: number) {
  const to = el.offsetHeight;
  if (!from || from === to || prefersReducedMotion()) return;
  el.animate([{ height: `${from}px` }, { height: `${to}px` }], {
    duration: MOVE_MS,
    easing: EASE_OUT_UI,
  });
}

/**
 * Folds an element to nothing (height, padding, the list gap and opacity),
 * then calls `done`. With reduced motion it only fades.
 */
export function collapseAway(el: HTMLElement, done: () => void, gap = 12) {
  const style = getComputedStyle(el);
  const frames: Keyframe[] = prefersReducedMotion()
    ? [{ opacity: 1 }, { opacity: 0 }]
    : [
        {
          height: `${el.offsetHeight}px`,
          paddingTop: style.paddingTop,
          paddingBottom: style.paddingBottom,
          marginBottom: "0px",
          opacity: 1,
        },
        {
          height: "0px",
          paddingTop: "0px",
          paddingBottom: "0px",
          marginBottom: `-${gap}px`,
          opacity: 0,
        },
      ];
  el.style.overflow = "hidden";
  const animation = el.animate(frames, {
    duration: MOVE_MS,
    easing: EASE_OUT_UI,
    fill: "forwards",
  });
  animation.onfinish = done;
  animation.oncancel = done;
}
